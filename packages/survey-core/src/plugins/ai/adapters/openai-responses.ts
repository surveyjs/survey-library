import type { AIPrompt } from "../service/prompt-types";
import { AIAdapterAnswer, adapterAnswer, adapterCall, adapterFailure, argsText, cutOffText, declinedText, errorBodyText, filteredText } from "./adapter-answer";

// The prompt's part of a Responses API request: the application adds the model, store, reasoning and its other settings.
// Section 9.1 is tool_choice "required"; strict is on by default here, and the schemas have optional properties, so it is
// switched off. A function_call of the history carries call_id only: a reasoning model refuses an item id without its
// reasoning item, and reasoning is not kept between steps.
export interface AIOpenAIResponsesRequest {
  instructions: string;
  input: Array<any>;
  tools: Array<{ type: "function", name: string, description: string, parameters: any, strict: false }>;
  tool_choice: "required";
}

export function toOpenAIResponsesRequest(prompt: AIPrompt): AIOpenAIResponsesRequest {
  const input: Array<any> = [];
  prompt.messages.forEach(m => {
    if (m.role === "assistant") {
      m.toolCalls.forEach(c => input.push({ type: "function_call", call_id: c.id, name: c.name, arguments: argsText(c.args) }));
    } else if (m.role === "tool") {
      input.push({ type: "function_call_output", call_id: m.toolCallId, output: m.content });
    } else {
      input.push({ role: "user", content: m.content });
    }
  });
  return {
    instructions: prompt.system,
    input: input,
    tools: prompt.tools.map(t => ({ type: "function" as const, name: t.name, description: t.description, parameters: t.parameters, strict: false as const })),
    tool_choice: "required",
  };
}

export function fromOpenAIResponsesResponse(raw: any): AIAdapterAnswer {
  const failed = errorBodyText(raw);
  if (!!failed) return { error: failed };
  const usage = raw.usage || {};
  const fail = (text: string) => adapterFailure(text, usage.input_tokens, usage.output_tokens);
  if (raw.status === "failed") return fail("The model failed.");
  if (raw.status === "incomplete") {
    const reason = !!raw.incomplete_details ? raw.incomplete_details.reason : "";
    return fail(reason === "max_output_tokens" ? cutOffText : reason === "content_filter" ? filteredText : "The model's answer is incomplete.");
  }
  const output: Array<any> = Array.isArray(raw.output) ? raw.output : [];
  const refusal = refusalOf(output);
  if (refusal !== undefined) return fail(declinedText(refusal));
  // reasoning items and text are not kept: the history carries the calls only
  const calls = output.filter(o => !!o && o.type === "function_call" && typeof o.name === "string").map(o => adapterCall(o.call_id, o.name, o.arguments));
  return adapterAnswer(calls, usage.input_tokens, usage.output_tokens);
}
// the text of a refusal part in the output's messages; undefined when there is none
function refusalOf(output: Array<any>): string {
  let res: string = undefined;
  output.forEach(o => {
    if (!o || o.type !== "message" || !Array.isArray(o.content)) return;
    o.content.forEach((part: any) => {
      if (!!part && part.type === "refusal" && res === undefined) res = typeof part.refusal === "string" ? part.refusal : "";
    });
  });
  return res;
}
