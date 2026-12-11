import { EventBase } from "survey-core";
import type { FilterAIRequest, IFilterAIRequestOwner, ISurveyAIPlugin, Question, SurveyModel } from "survey-core";
import type { AIStepRequest } from "./protocol/types";
import { createAIId } from "./protocol/agent-loop";
import { AIStepClient, IAIStepClient } from "./protocol/step-client";
import { FilterAIProtocolRequest } from "./filter/filter-ai-protocol";
import { AILocalStepClient } from "./service/local-step-client";
import { mergeAIPrompts } from "./service/prompt-merge";
import type { AIPrompt, AIPromptAnswer, AIPromptBundle, AIPromptSet, AIProviderToolCall } from "./service/prompt-types";
import { AIPromptCallbackAnswer, AIPromptEvent, AIRequestSendingEvent, IAIRequestHost } from "./ai-events";

export interface ISurveyAIPluginOptions {
  // the AI server (survey-ai-server): it builds the prompts, the survey sends only its contexts
  serviceUrl?: string;
  // the prompts (survey-core/ai-prompts): the survey builds them and onPrompt sends them; they win over serviceUrl
  prompts?: AIPromptBundle | Array<AIPromptBundle>;
}

// onPrompt's handlers may be async: the plugin sees what each returns, so a rejected promise ends the request
class AIPromptEventBase extends EventBase<SurveyAIPlugin, AIPromptEvent> {
  public fireAndCollect(sender: SurveyAIPlugin, options: AIPromptEvent): Array<any> {
    const results: Array<any> = [];
    this.runCallbacks((callback: (sender: SurveyAIPlugin, options: AIPromptEvent) => any): void => { results.push(callback(sender, options)); });
    return results;
  }
}

// The AI of a survey (survey-core/ai): it puts itself on the survey (survey.aiPlugin), and the survey's Filter
// Controls ask AI through it - the AI server of serviceUrl, or the application's model through onPrompt with the
// prompts built here. A form without it loads no AI code.
export class SurveyAIPlugin implements ISurveyAIPlugin, IAIRequestHost {
  // Raised before every step sent to the AI server: add the application's headers, or cancel the step.
  public onRequestSending: EventBase<SurveyAIPlugin, AIRequestSendingEvent> = new EventBase<SurveyAIPlugin, AIRequestSendingEvent>();
  public readonly serviceUrl: string;
  private promptEvent: AIPromptEventBase = new AIPromptEventBase();
  private promptSet: AIPromptSet;
  private isDisposed: boolean = false;

  constructor(public survey: SurveyModel, options?: ISurveyAIPluginOptions) {
    const opts: ISurveyAIPluginOptions = options || {};
    this.serviceUrl = opts.serviceUrl || "";
    // a mistake in the bundles is the developer's: it shows at once, not at the first request
    if (!!opts.prompts)this.promptSet = mergeAIPrompts(opts.prompts);
    survey.aiPlugin = this;
  }
  // Raised with the prompt of every step when the plugin has prompts: send it to a model and pass the model's tool
  // calls (or an error text) to callback. Without a handler the survey offers no AI.
  public get onPrompt(): EventBase<SurveyAIPlugin, AIPromptEvent> {
    return this.promptEvent;
  }
  public get isLocal(): boolean {
    return !!this.promptSet;
  }
  public isFilterAIAvailable(): boolean {
    if (this.isDisposed) return false;
    return this.isLocal ? !this.promptEvent.isEmpty : !!this.serviceUrl;
  }
  public createFilterAIRequest(owner: IFilterAIRequestOwner & Question): FilterAIRequest {
    return new FilterAIProtocolRequest(owner, this);
  }
  public createStepClient(): IAIStepClient {
    if (this.isLocal) return new AILocalStepClient(this.promptSet, (prompt, request, signal) => this.firePrompt(prompt, request, signal));
    return new AIStepClient(this.serviceUrl);
  }
  public fireRequestSending(options: AIRequestSendingEvent): void {
    this.onRequestSending.fire(this, options);
  }
  public dispose(): void {
    this.isDisposed = true;
    if (this.survey.aiPlugin === this)this.survey.aiPlugin = undefined;
    this.onRequestSending.clear();
    this.promptEvent.clear();
  }
  // onPrompt as a promise: the first callback settles it, a stop rejects it, anything later is ignored
  private firePrompt(prompt: AIPrompt, request: AIStepRequest, signal: AbortSignal): Promise<AIPromptAnswer> {
    return new Promise<AIPromptAnswer>((resolve, reject) => {
      if (signal.aborted) {
        reject(createAbortError());
        return;
      }
      if (this.promptEvent.isEmpty) {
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
        this.promptEvent.fireAndCollect(this, options).forEach((res: any) => {
          if (!!res && typeof res.then === "function") res.then(undefined, fail);
        });
      } catch(e) {
        fail(e);
      }
    });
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
