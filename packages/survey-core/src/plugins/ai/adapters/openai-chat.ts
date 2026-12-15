import type { AIPrompt, AIProviderMessage } from "../service/prompt-types";
import { AIAdapterAnswer, adapterAnswer, adapterCall, adapterFailure, argsText, cutOffText, declinedText, errorBodyText, filteredText } from "./adapter-answer";

// The prompt's part of a Chat Completions request: the application adds the model and its other settings. Section 9.1
// (tool calls only) is tool_choice "required"; the tools go without strict, since their schemas have optional properties.
export interface AIOpenAIChatRequest {
  messages: Array<any>;
  tools: Array<{ type: "function", function: { name: string, description: string, parameters: any } }>;
  tool_choice: "required";
}

export function toOpenAIChatRequest(prompt: AIPrompt): AIOpenAIChatRequest {
  const messages: Array<any> = [{ role: "system", content: prompt.system }];
  prompt.messages.forEach(m => {
    const message = toChatMessage(m);
    if (!!message) messages.push(message);
  });
  return {
    messages: messages,
    tools: prompt.tools.map(t => ({ type: "function" as const, function: { name: t.name, description: t.description, parameters: t.parameters } })),
    tool_choice: "required",
  };
}
function toChatMessage(m: AIProviderMessage): any {
  if (m.role === "assistant") {
    if (m.toolCalls.length === 0) return undefined;
    return { role: "assistant", content: null, tool_calls: m.toolCalls.map(c => ({ id: c.id, type: "function", function: { name: c.name, arguments: argsText(c.args) } })) };
  }
  if (m.role === "tool") return { role: "tool", tool_call_id: m.toolCallId, content: m.content };
  return { role: "user", content: m.content };
}

export function fromOpenAIChatResponse(raw: any): AIAdapterAnswer {
  const failed = errorBodyText(raw);
  if (!!failed) return { error: failed };
  const choice = Array.isArray(raw.choices) && !!raw.choices[0] ? raw.choices[0] : {};
  const message = choice.message || {};
  const usage = raw.usage || {};
  const fail = (text: string) => adapterFailure(text, usage.prompt_tokens, usage.completion_tokens);
  if (typeof message.refusal === "string" && !!message.refusal) return fail(declinedText(message.refusal));
  if (choice.finish_reason === "length") return fail(cutOffText);
  if (choice.finish_reason === "content_filter") return fail(filteredText);
  const toolCalls: Array<any> = Array.isArray(message.tool_calls) ? message.tool_calls : [];
  const calls = toolCalls.filter(c => !!c && !!c.function && typeof c.function.name === "string")
    .map(c => adapterCall(c.id, c.function.name, c.function.arguments));
  return adapterAnswer(calls, usage.prompt_tokens, usage.completion_tokens);
}
