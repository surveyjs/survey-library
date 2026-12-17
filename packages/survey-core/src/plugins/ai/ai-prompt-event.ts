import { EventBase } from "survey-core";
import type { AIStepRequest } from "./protocol/types";
import { createAIId } from "./protocol/agent-loop";
import type { AIPrompt, AIPromptAnswer, AIProviderToolCall } from "./service/prompt-types";
import type { AIPromptCallbackAnswer, AIPromptEvent } from "./ai-events";

// The onPrompt event of an AI plugin (SurveyAIPlugin here; Survey Creator's CreatorAIPlugin takes it from here too):
// send() raises it for one model call and waits for the answer. The first callback settles the call, a stop rejects
// it, anything later is ignored. Handlers may be async: a throw or a rejected promise ends the call with its error.
export class AIPromptEventBase<TSender> extends EventBase<TSender, AIPromptEvent> {
  public send(sender: TSender, prompt: AIPrompt, request: AIStepRequest, signal: AbortSignal): Promise<AIPromptAnswer> {
    return new Promise<AIPromptAnswer>((resolve, reject) => {
      if (signal.aborted) {
        reject(createAbortError());
        return;
      }
      if (this.isEmpty) {
        reject(new Error("No onPrompt handler sends the prompt to a model."));
        return;
      }
      let isSettled = false;
      const onAbort = (): void => {
        if (isSettled) return;
        isSettled = true;
        reject(createAbortError());
      };
      const settle = (action: () => void): void => {
        if (isSettled) return;
        isSettled = true;
        signal.removeEventListener("abort", onAbort);
        action();
      };
      const fail = (e: any): void => settle(() => reject(e instanceof Error ? e : new Error(readErrorText(e))));
      signal.addEventListener("abort", onAbort);
      const options: AIPromptEvent = {
        prompt: prompt, contextType: request.contextType, request: request, signal: signal,
        callback: (answer: AIPromptCallbackAnswer): void => {
          if (!answer || typeof answer !== "object") {
            fail("The application's model gave no answer.");
          } else if (!!(<any>answer).error) {
            // an endpoint's envelope passed through as is ({ toolCalls, error: null }) is an answer
            fail((<any>answer).error);
          } else {
            settle(() => resolve(readPromptAnswer(<any>answer)));
          }
        },
      };
      try {
        this.fireAndCollect(sender, options).forEach((res: any) => {
          if (!!res && typeof res.then === "function") res.then(undefined, fail);
        });
      } catch(e) {
        fail(e);
      }
    });
  }
  // what each handler returns: a rejected promise ends the call
  private fireAndCollect(sender: TSender, options: AIPromptEvent): Array<any> {
    const results: Array<any> = [];
    this.runCallbacks((callback: (sender: TSender, options: AIPromptEvent) => any): void => { results.push(callback(sender, options)); });
    return results;
  }
}

// The answer of the application's model as the step core takes it: each call with an id, args given as JSON text
// (OpenAI's tool calls) parsed; args that are not JSON stay undefined, and the step core drops the call (bad_json).
function readPromptAnswer(answer: { toolCalls?: Array<any>, usage?: any }): AIPromptAnswer {
  const calls: Array<any> = Array.isArray(answer.toolCalls) ? answer.toolCalls : [];
  return {
    toolCalls: calls.filter(c => !!c && typeof c.name === "string").map((c: any): AIProviderToolCall => ({
      id: typeof c.id === "string" && !!c.id ? c.id : createAIId(), name: c.name, args: readArgs(c.args),
    })),
    usage: answer.usage,
  };
}
function readArgs(args: any): any {
  if (typeof args !== "string") return args;
  try {
    return JSON.parse(args);
  } catch{
    return undefined;
  }
}
// the text the user sees for an error the application gave: a text, an Error or a { message }
function readErrorText(error: any): string {
  if (typeof error === "string" && !!error) return error;
  if (!!error && typeof error === "object" && typeof error.message === "string" && !!error.message) return error.message;
  return "The application's model failed.";
}
function createAbortError(): Error {
  return Object.assign(new Error("The request was stopped."), { name: "AbortError" });
}
