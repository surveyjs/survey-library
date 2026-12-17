import type { AIPromptAnswer, AIProviderToolCall, AIUsage } from "../service/prompt-types";

// What every from*Response gives (survey-ai-server's PROTOCOL.md section 12): the calls for onPrompt's callback or an AI
// server's provider, or the error of a refusal, of an answer cut off by a limit, or of the API's error body. A call's id
// is a string - empty when the API gave none: the step core gives it one. A refusal or a cut-off answer was paid for: its
// usage comes with the error, and an AI server's provider passes it on with its thrown error, to meter the step.
export type AIAdapterAnswer = AIPromptAnswer | { error: string, usage?: AIUsage };

export const cutOffText = "The model's answer was cut off by its token limit.";
export const filteredText = "The model's answer was stopped by its content filter.";
export const contextFullText = "The prompt does not fit the model's context window.";
// a refusal the API reports: no retry - asking once more meets the same classifier
export function declinedText(detail?: string): string {
  return !detail ? "The model declined the request." : "The model declined the request: " + detail;
}

export function adapterCall(id: any, name: string, args: any): AIProviderToolCall {
  return { id: typeof id === "string" ? id : "", name: name, args: readArgs(args) };
}
// arguments given as JSON text (OpenAI): blank is no arguments; text that is not JSON stays text, and the step core drops
// the call as bad_json and asks once more
function readArgs(args: any): any {
  if (typeof args !== "string") return args;
  if (!args.trim()) return {};
  try {
    return JSON.parse(args);
  } catch{
    return args;
  }
}
// the arguments of a call in the history: an object (a kept call's args passed its schema; anything else is no arguments)
export function argsObject(args: any): any {
  return !!args && typeof args === "object" && !Array.isArray(args) ? args : {};
}
export function argsText(args: any): string {
  return JSON.stringify(argsObject(args));
}
export function adapterAnswer(calls: Array<AIProviderToolCall>, input: any, output: any): AIPromptAnswer {
  const res: AIPromptAnswer = { toolCalls: calls };
  const usage = readUsage(input, output);
  if (!!usage) res.usage = usage;
  return res;
}
export function adapterFailure(text: string, input: any, output: any): { error: string, usage?: AIUsage } {
  const res: { error: string, usage?: AIUsage } = { error: text };
  const usage = readUsage(input, output);
  if (!!usage) res.usage = usage;
  return res;
}
function readUsage(input: any, output: any): AIUsage {
  if (typeof input !== "number" && typeof output !== "number") return undefined;
  return { inputTokens: typeof input === "number" ? input : 0, outputTokens: typeof output === "number" ? output : 0 };
}
// The error a raw answer is: not an object (a proxy's HTML page read as text), or the API's error body passed on as is
// ({ type: "error", error: { message } } of Anthropic, { error: { message } } of OpenAI); "" for an answer
export function errorBodyText(raw: any): string {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return "The model API gave no answer.";
  const error = raw.error;
  if (!error) return "";
  if (typeof error === "string") return error;
  return typeof error.message === "string" && !!error.message ? error.message : "The model API answered with an error.";
}
