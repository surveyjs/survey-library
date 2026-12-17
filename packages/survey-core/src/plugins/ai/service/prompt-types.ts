import type { AIMode } from "../protocol/types";

// One tool of a prompt bundle (tools/<protocol version>/<name>.json): the schema the model gets and what a call is
// checked by.
export interface AIToolSchema {
  name: string;
  description: string;
  // "client": the client runs it; "server": the step core answers it (load_instructions)
  side: "client" | "server";
  kind: string;
  modes: Array<AIMode>;
  contextTypes: Array<string>;
  inputSchema: any;
  // the argument that holds an expression: a call whose expression does not parse is dropped
  parseArg?: string;
  // the operation of restrictions.allowedOperations a call needs: a tool whose operation the request's restrictions do
  // not allow is not offered
  operation?: string;
  caps?: { [name: string]: number };
}
export interface AIPromptLimits {
  maxSteps: number;
  maxLoadsPerStep: number;
  caps: { [name: string]: number };
}
// An instruction file the model loads by name (load_instructions): a path, or a skill - its file and the tools it
// brings, offered from the next model call of the step on
export type AILoadable = string | { file: string, tools?: Array<string> };
export interface AIPromptContext {
  root: string;
  always: Array<string>;
  loadable?: { [name: string]: AILoadable };
  // a file added by a field of the request's context (the property context: one per propertyKind)
  variants?: { key: string, files: { [value: string]: string } };
  // the tools every prompt of the context offers; a skill adds its own when it is loaded
  tools: Array<string>;
  // the last line of the system prompt: {ui} and {editing} are the request's locales
  localeLine?: string;
  limits?: { maxSteps?: number, maxLoadsPerStep?: number, caps?: { [name: string]: number } };
}
// What survey-core/ai/prompts and survey-creator-core/ai/prompts export: the texts and tool schemas of their
// contexts. A bundle is self-contained: its contexts name only its own files and tools.
export interface AIPromptBundle {
  name: string;
  protocol: Array<string>;
  files: { [path: string]: string };
  // the schemas each protocol version added or changed
  tools: { [version: string]: Array<AIToolSchema> };
  contexts: { [contextType: string]: AIPromptContext };
  limits: AIPromptLimits;
}
// A context with its own bundle's files and tools and its limits (mergeAIPrompts).
export interface AIMergedContext {
  bundle: string;
  context: AIPromptContext;
  files: { [path: string]: string };
  tools: { [version: string]: Array<AIToolSchema> };
  limits: AIPromptLimits;
}
// The bundles of an application, checked and merged once.
export interface AIPromptSet {
  protocol: Array<string>;
  contexts: { [contextType: string]: AIMergedContext };
}

// The prompt of one model call: what a provider gets on the AI server and what onPrompt gets in the browser.
export interface AIProviderTool { name: string, description: string, parameters: any }
export interface AIProviderToolCall { id: string, name: string, args: any }
export type AIProviderMessage =
  | { role: "user", content: string }
  | { role: "assistant", toolCalls: Array<AIProviderToolCall> }
  | { role: "tool", toolCallId: string, content: string };
export interface AIPrompt {
  system: string;
  messages: Array<AIProviderMessage>;
  tools: Array<AIProviderTool>;
}
export interface AIUsage { inputTokens: number, outputTokens: number }
export interface AIPromptAnswer {
  toolCalls: Array<AIProviderToolCall>;
  usage?: AIUsage;
}
export type AISendPrompt = (prompt: AIPrompt, signal: AbortSignal) => Promise<AIPromptAnswer>;
