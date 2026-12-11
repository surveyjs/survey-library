import type { AIContextType, AIStepRequest } from "./protocol/types";
import type { IAIStepClient } from "./protocol/step-client";
import type { AIPrompt, AIUsage } from "./service/prompt-types";

// The payload of SurveyAIPlugin.onRequestSending: raised before every step sent to the AI server (serviceUrl). Add
// the application's headers (authorization) to headers, or set cancel to true to keep the step from being sent.
export interface AIRequestSendingEvent {
  request: AIStepRequest;
  headers: { [name: string]: string };
  cancel: boolean;
}

// The answer to an onPrompt: the model's tool calls (args as an object or as JSON text; a call without an id gets
// one), or an error text the user sees.
export type AIPromptCallbackAnswer =
  | { toolCalls: Array<{ id?: string, name: string, args: any }>, usage?: AIUsage }
  | { error: string };

// The payload of SurveyAIPlugin.onPrompt (the prompt built in the browser): send prompt to a model however the
// application does it and pass the answer to callback. Only the first callback counts; once signal aborts, none is
// needed.
export interface AIPromptEvent {
  prompt: AIPrompt;
  contextType: AIContextType;
  // the protocol step the prompt is for
  request: AIStepRequest;
  signal: AbortSignal;
  callback: (answer: AIPromptCallbackAnswer) => void;
}

// What a feature's protocol request needs of its plugin: the transport of the steps and the hook of their headers.
export interface IAIRequestHost {
  createStepClient(): IAIStepClient;
  // true: the prompt is built here and goes to onPrompt - there is no HTTP request to add headers to
  readonly isLocal: boolean;
  fireRequestSending(options: AIRequestSendingEvent): void;
}
