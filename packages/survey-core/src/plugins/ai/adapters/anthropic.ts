import type { AIPrompt, AIProviderMessage } from "../service/prompt-types";
import { AIAdapterAnswer, adapterAnswer, adapterCall, adapterFailure, argsObject, contextFullText, cutOffText, declinedText, errorBodyText } from "./adapter-answer";

// Section 9.1 (tool calls only) in Anthropic's terms: newer Claude models reject a forced tool_choice, so the request has
// "auto" and the system prompt asks for tool calls; a text answer still gets the step core's retry (9.5)
const toolsOnlyLine = "Always answer by calling one or more of the tools. Never answer with plain text.";

// The prompt's part of a Messages API request: the application adds the model, max_tokens and its other settings
export interface AIAnthropicRequest {
  system: string;
  messages: Array<{ role: "user" | "assistant", content: Array<any> }>;
  tools: Array<{ name: string, description: string, input_schema: any }>;
  tool_choice: { type: "auto" };
}

export function toAnthropicRequest(prompt: AIPrompt): AIAnthropicRequest {
  return {
    system: prompt.system + "\n\n" + toolsOnlyLine,
    messages: toAnthropicTurns(prompt.messages),
    tools: prompt.tools.map(t => ({ name: t.name, description: t.description, input_schema: t.parameters })),
    tool_choice: { type: "auto" },
  };
}
// Anthropic wants alternating turns: consecutive user and tool messages make one user turn - its tool_result blocks first
// (the API's rule after tool_use), then its text - and consecutive assistant messages one assistant turn
function toAnthropicTurns(messages: Array<AIProviderMessage>): Array<{ role: "user" | "assistant", content: Array<any> }> {
  const turns: Array<{ role: "user" | "assistant", content: Array<any> }> = [];
  const turnOf = (role: "user" | "assistant"): Array<any> => {
    const last = turns[turns.length - 1];
    if (!!last && last.role === role) return last.content;
    turns.push({ role: role, content: [] });
    return turns[turns.length - 1].content;
  };
  messages.forEach(m => {
    if (m.role === "assistant") {
      if (m.toolCalls.length === 0) return;
      const content = turnOf("assistant");
      m.toolCalls.forEach(c => content.push({ type: "tool_use", id: c.id, name: c.name, input: argsObject(c.args) }));
    } else if (m.role === "tool") {
      const content = turnOf("user");
      let at = 0;
      while(at < content.length && content[at].type === "tool_result") at++;
      content.splice(at, 0, { type: "tool_result", tool_use_id: m.toolCallId, content: m.content });
    } else if (!!m.content) {
      turnOf("user").push({ type: "text", text: m.content });
    }
  });
  return turns;
}

export function fromAnthropicResponse(raw: any): AIAdapterAnswer {
  const failed = errorBodyText(raw);
  if (!!failed) return { error: failed };
  const usage = raw.usage || {};
  const fail = (text: string) => adapterFailure(text, usage.input_tokens, usage.output_tokens);
  if (raw.stop_reason === "refusal") {
    const details = raw.stop_details;
    return fail(declinedText(!!details && typeof details.category === "string" ? details.category : ""));
  }
  if (raw.stop_reason === "max_tokens") return fail(cutOffText);
  if (raw.stop_reason === "model_context_window_exceeded") return fail(contextFullText);
  // thinking and text blocks are not kept: the history carries the calls only (PROTOCOL.md section 12, "Reasoning")
  const blocks: Array<any> = Array.isArray(raw.content) ? raw.content : [];
  const calls = blocks.filter(b => !!b && b.type === "tool_use" && typeof b.name === "string").map(b => adapterCall(b.id, b.name, b.input));
  return adapterAnswer(calls, usage.input_tokens, usage.output_tokens);
}
