// The wire types of the SurveyJS AI protocol: what a client (a Filter Control, Survey Creator's AI plugin)
// sends to an AI server's /step endpoint and the events the server streams back. The server builds the
// system prompt; a client sends only the user's text, its context, what the application allows and the
// history. PROTOCOL.md of survey-ai-server is the specification.

export const aiProtocolVersion = "1.0";
// The most steps one request takes on the client's side, whatever the server allows: a guard against a server
// that never ends a request. A server's own limit is lower and answers STEP_LIMIT first.
export const aiClientMaxSteps = 20;

export type AIContextType = "expression" | "property" | "element" | "survey" | "filter";
export type AIMode = "propose" | "apply";
// who asks: for the server's logs and diagnostics, never a gate
export interface AIClientInfo { name: string, version?: string }

export interface AIStepRequest {
  protocol: string;
  client: AIClientInfo;
  contextType: AIContextType;
  mode: AIMode;
  requestId: string;
  conversationId: string;
  step: number;
  locale: { ui: string, editing: string };
  messages: Array<AIStepMessage>;
}

export type AIStepMessage = AIStepUserMessage | AIStepAssistantMessage | AIStepToolResultMessage;

export interface AIStepUserMessage {
  role: "user";
  text: string;
  // the feature's context, a shape per context type; the server reads only the newest one in full
  context?: any;
  // what the application lets this request do (Survey Creator's restrictions)
  restrictions?: any;
  answerTo?: { toolCallId: string, optionId?: string };
}
export interface AIStepAssistantMessage {
  role: "assistant";
  toolCalls: Array<AIToolCall>;
  loadedInstructions?: Array<string>;
  // the server's signature of the turn: a client sends the turn back untouched
  sig: string;
}
export interface AIStepToolResultMessage {
  role: "tool";
  toolCallId: string;
  name: string;
  result: AIToolResult;
}

export interface AIToolCall { id: string, name: string, args: { [name: string]: any } }
export type AIToolErrorCode = "NOT_FOUND" | "AMBIGUOUS" | "RESTRICTED" | "INVALID_ARGS" | "INVALID_VALUE" | "CANCELLED";
export type AIToolResult =
  | { ok: true, data: any }
  | { ok: false, error: AIToolErrorCode, message: string, details?: any };

export type AIErrorCode =
  | "PROTOCOL_UNSUPPORTED" | "BUNDLE_UNAVAILABLE" | "CONTEXT_TYPE_UNSUPPORTED"
  | "AUTH_FAILED" | "RATE_LIMITED" | "INVALID_REQUEST" | "HISTORY_TAMPERED" | "STEP_LIMIT"
  | "LLM_INVALID_OUTPUT" | "LLM_UNAVAILABLE" | "TIMEOUT" | "INTERNAL";
export interface AIErrorBody {
  code: AIErrorCode;
  message: string;
  retryAfterSec?: number;
  // with PROTOCOL_UNSUPPORTED: the protocol versions the server speaks
  supported?: { protocol: Array<string> };
}

export type AIServerStatusPhase = "thinking" | "loading_instructions" | "validating_output";
export type AIStreamEvent =
  | { type: "status", phase: AIServerStatusPhase, detail?: string }
  | { type: "tool_call", call: AIToolCall }
  | { type: "ask_user", call: AIToolCall }
  | { type: "reply", call: AIToolCall }
  | { type: "assistant", message: AIStepAssistantMessage }
  | { type: "error", error: AIErrorBody }
  | { type: "done", usage?: { inputTokens: number, outputTokens: number }, stepsLeft: number };

// The check of a proposed value, returned in the write tool's result: the model fixes the findings while
// attempts remain.
export interface AIValidationFinding {
  severity: "error" | "warning" | "info";
  code: string;
  message: string;
  fix?: string;
}
export interface AIValidationResult {
  ok: boolean;
  stage: "syntax" | "serializer" | "lint" | "kind";
  findings: Array<AIValidationFinding>;
  attempt: number;
  attemptsLeft: number;
}
