import type { AIPrompt, AIPromptAnswer, AIPromptBundle, AISendPrompt, AIToolSchema } from "../../src/plugins/ai/service/prompt-types";
import type { AIStepRequest } from "../../src/plugins/ai/protocol/types";

const object = (properties: any, required: Array<string> = []): any => ({ type: "object", additionalProperties: false, required: required, properties: properties });
function tool(name: string, inputSchema: any, extra: any = {}): AIToolSchema {
  return Object.assign({ name: name, description: name + " 1.0", side: "client", kind: "conversation", modes: ["propose", "apply"],
    contextTypes: ["ctx", "other"], inputSchema: inputSchema }, extra);
}
// Two contexts: "ctx" has a variant, a loadable file, a skill (a loadable file that brings a tool of an operation), a
// server tool, an expression tool, a tool of one mode and a tool of protocol 1.1, and limits of its own; "other" has
// its own locale line.
export function testBundle(): AIPromptBundle {
  return {
    name: "test-bundle",
    protocol: ["1.0", "1.1"],
    files: { "shared/safety.md": "SAFETY", "ctx/root.md": "ROOT", "ctx/kind-a.md": "KIND A", "ctx/more.md": "MORE", "ctx/skill.md": "SKILL", "other/root.md": "OTHER ROOT" },
    tools: {
      "1.0": [
        tool("ask_user", object({ question: { type: "string", maxLength: 300 } }, ["question"])),
        tool("reply", object({ text: { type: "string" } }, ["text"])),
        tool("set_value", object({ value: { type: "string" } }, ["value"]), { kind: "write", parseArg: "value" }),
        tool("apply_only", object({}), { kind: "write", modes: ["apply"] }),
        tool("load_instructions", object({ name: { type: "string", enum: ["__FILLED_BY_GENERATOR__"] } }, ["name"]), { side: "server", kind: "instructions" }),
        tool("skill_tool", object({ n: { type: "number" } }), { kind: "write", operation: "addElement" }),
      ],
      "1.1": [
        tool("set_value", object({ value: { type: "string" } }, ["value"]), { kind: "write", parseArg: "value", description: "set_value 1.1" }),
        tool("new_in_11", object({})),
      ],
    },
    contexts: {
      ctx: {
        root: "ctx/root.md", always: ["shared/safety.md"], loadable: { more: "ctx/more.md", skill: { file: "ctx/skill.md", tools: ["skill_tool"] } },
        variants: { key: "kind", files: { a: "ctx/kind-a.md" } },
        tools: ["ask_user", "reply", "set_value", "apply_only", "load_instructions", "new_in_11"],
        limits: { maxSteps: 3, caps: { toolCallsPerStep: 2 } },
      },
      other: { root: "other/root.md", always: [], tools: ["reply"], localeLine: "UI {ui}, survey {editing}." },
    },
    limits: { maxSteps: 8, maxLoadsPerStep: 2, caps: { toolCallsPerStep: 4, userText: 2000 } },
  };
}
// the body of one step; over replaces any key
export function stepRequest(over: any = {}): AIStepRequest {
  return Object.assign({
    protocol: "1.0", client: { name: "test" }, contextType: "ctx", mode: "propose", requestId: "q1", conversationId: "c1", step: 0,
    locale: { ui: "en", editing: "fr" }, messages: [{ role: "user", text: "hello", context: { kind: "a" } }],
  }, over);
}
// a model that answers each call with the next list of calls (the last one repeats) and records the prompts
export function scriptedModel(answers: Array<Array<any>>): { send: AISendPrompt, prompts: Array<AIPrompt> } {
  const prompts: Array<AIPrompt> = [];
  const send: AISendPrompt = async (prompt: AIPrompt): Promise<AIPromptAnswer> => {
    prompts.push(prompt);
    return { toolCalls: answers[Math.min(prompts.length - 1, answers.length - 1)], usage: { inputTokens: 1, outputTokens: 2 } };
  };
  return { send: send, prompts: prompts };
}
