import type { AIStepAssistantMessage, AIStepRequest, AIStreamEvent } from "../protocol/types";
import type { IAIStepClient } from "../protocol/step-client";
import { prepareAIStep, runAIStep, AIStepResult } from "./step";
import type { AIPrompt, AIPromptAnswer, AIPromptSet } from "./prompt-types";

export type AILocalSendPrompt = (prompt: AIPrompt, request: AIStepRequest, signal: AbortSignal) => Promise<AIPromptAnswer>;

// A step of the SurveyJS AI protocol run in the browser: the prompt the AI server would build from the same bundles
// goes to the application's model (sendPrompt), and its calls are checked as the server checks them. It reports the
// events of the server's stream; the turns are not signed - the history never leaves the browser.
export class AILocalStepClient implements IAIStepClient {
  constructor(private prompts: AIPromptSet, private sendPrompt: AILocalSendPrompt) { }
  public async send(request: AIStepRequest, options: { signal?: AbortSignal, headers?: { [name: string]: string } },
    onEvent: (e: AIStreamEvent) => void): Promise<void> {
    const prepared = prepareAIStep(this.prompts, request);
    if (!!prepared.error) {
      onEvent({ type: "error", error: prepared.error });
      return;
    }
    const plan = prepared.plan;
    if (request.step >= plan.limits.maxSteps) {
      onEvent({ type: "error", error: { code: "STEP_LIMIT", message: "Too many steps for one request." } });
      return;
    }
    const signal = (!!options && options.signal) || new AbortController().signal;
    onEvent({ type: "status", phase: "thinking" });
    let result: AIStepResult;
    try {
      result = await runAIStep(plan, request, (prompt: AIPrompt, s: AbortSignal) => this.sendPrompt(prompt, request, s), {
        signal: signal,
        onLoading: (): void => onEvent({ type: "status", phase: "loading_instructions" }),
      });
    } catch(e) {
      // a stop: the agent loop ends the request itself
      if (signal.aborted) return;
      onEvent({ type: "error", error: { code: "LLM_UNAVAILABLE", message: (!!e && e.message) || String(e) } });
      onEvent({ type: "done", stepsLeft: 0 });
      return;
    }
    const stepsLeft = plan.limits.maxSteps - request.step - 1;
    if (result.calls.length === 0) {
      onEvent({ type: "error", error: { code: "LLM_INVALID_OUTPUT", message: "The model produced no valid tool call." } });
      onEvent({ type: "done", usage: result.usage, stepsLeft: stepsLeft });
      return;
    }
    result.calls.forEach(call => {
      if (call.name === "ask_user") onEvent({ type: "ask_user", call: call });
      else if (call.name === "reply") onEvent({ type: "reply", call: call });
      else onEvent({ type: "tool_call", call: call });
    });
    const message: AIStepAssistantMessage = { role: "assistant", toolCalls: result.calls, sig: "" };
    if (result.loaded.length > 0) message.loadedInstructions = result.loaded;
    onEvent({ type: "assistant", message: message });
    onEvent({ type: "done", usage: result.usage, stepsLeft: stepsLeft });
  }
}
