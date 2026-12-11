import type { AIStepRequest } from "./protocol/types";
import type { IAIStepClient } from "./protocol/step-client";

// The payload of SurveyAIPlugin.onRequestSending: raised before every step sent to the AI server (serviceUrl). Add
// the application's headers (authorization) to headers, or set cancel to true to keep the step from being sent.
export interface AIRequestSendingEvent {
  request: AIStepRequest;
  headers: { [name: string]: string };
  cancel: boolean;
}

// What a feature's protocol request needs of its plugin: the transport of the steps and the hook of their headers.
export interface IAIRequestHost {
  createStepClient(): IAIStepClient;
  fireRequestSending(options: AIRequestSendingEvent): void;
}
