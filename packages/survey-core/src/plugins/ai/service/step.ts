import { ConditionsParser } from "survey-core";
import type { AIErrorBody, AIStepRequest, AIToolCall } from "../protocol/types";
import { createAIId } from "../protocol/agent-loop";
import { validateBySchema } from "./schema";
import { loadableEntry } from "./prompt-merge";
import type { AIMergedContext, AIPrompt, AIPromptLimits, AIPromptSet, AIProviderMessage, AIProviderToolCall, AISendPrompt, AIToolSchema, AIUsage } from "./prompt-types";

// One step of the SurveyJS AI protocol without its transport, moved from survey-ai-server's handler (PROTOCOL.md
// sections 8.2, 8.3, 9.1, 9.3, 9.5-9.7): the AI server and the browser (AILocalStepClient) build the same prompt
// from the same bundles and check the model's calls the same way. Signing the turns stays on the server.

// the last line of a system prompt whose context has no localeLine of its own
const defaultLocaleLine = "The Creator UI locale is \"{ui}\"; the survey editing locale is \"{editing}\".";
const loadToolName = "load_instructions";
export const maxContextInstructions = 2000;

function hasOwn(obj: any, key: any): boolean {
  return !!obj && typeof key === "string" && Object.prototype.hasOwnProperty.call(obj, key);
}
function parseVersion(v: string): [number, number] {
  const m = /^(\d+)\.(\d+)$/.exec(v === undefined || v === null ? "" : String(v));
  return !!m ? [Number(m[1]), Number(m[2])] : undefined;
}
// the newest supported version with the client's MAJOR and a MINOR not above the client's
export function negotiateProtocol(requested: string, supported: Array<string>): string {
  const r = parseVersion(requested);
  if (!r) return undefined;
  let best: string = undefined;
  supported.forEach(v => {
    const s = parseVersion(v);
    if (!s || s[0] !== r[0] || s[1] > r[1]) return;
    if (!best || s[1] > parseVersion(best)[1]) best = v;
  });
  return best;
}
// each tool of the context's bundle in its newest schema of a version not above the negotiated one
export function toolsFor(context: AIMergedContext, version: string): Array<AIToolSchema> {
  const [major, minor] = parseVersion(version);
  const versions = Object.keys(context.tools).filter(v => { const p = parseVersion(v); return !!p && p[0] === major && p[1] <= minor; })
    .sort((a, b) => parseVersion(a)[1] - parseVersion(b)[1]);
  const byName: { [name: string]: AIToolSchema } = {};
  const names: Array<string> = [];
  versions.forEach(v => context.tools[v].forEach(t => {
    if (!hasOwn(byName, t.name)) names.push(t.name);
    byName[t.name] = t;
  }));
  return names.map(n => byName[n]);
}

export interface AIStepPlan {
  protocol: string;
  contextType: string;
  context: AIMergedContext;
  limits: AIPromptLimits;
  // every tool of the request's mode the context may offer: its own and those its skills bring (offeredTools: one call's)
  tools: Array<AIToolSchema>;
}
export interface AIStepPreparation {
  plan?: AIStepPlan;
  error?: AIErrorBody;
}
// What a step may use (sections 8.2, 8.3): the protocol version, the context and its tools; an error the client
// shows else. The step limit is the caller's: the AI server counts the signed turns, the browser its own steps.
export function prepareAIStep(prompts: AIPromptSet, request: AIStepRequest): AIStepPreparation {
  const supported = { protocol: prompts.protocol.slice() };
  const protocol = negotiateProtocol(request.protocol, prompts.protocol);
  if (!protocol) return { error: { code: "PROTOCOL_UNSUPPORTED", message: "Protocol " + request.protocol + " is not supported.", supported: supported } };
  // own keys only: "constructor" or "__proto__" is not a context
  const context = hasOwn(prompts.contexts, request.contextType) ? prompts.contexts[request.contextType] : undefined;
  if (!context) return { error: { code: "CONTEXT_TYPE_UNSUPPORTED", message: "Unknown context type.", supported: supported } };
  const loadable = context.context.loadable || {};
  const names = Object.keys(loadable).reduce((res: Array<string>, n) => res.concat(loadableEntry(loadable[n]).tools), context.context.tools.slice());
  const tools = toolsFor(context, protocol).filter(t => names.indexOf(t.name) > -1 && t.modes.indexOf(request.mode) > -1);
  return { plan: { protocol: protocol, contextType: request.contextType, context: context, limits: context.limits, tools: tools } };
}

// the loadable names of the context among the given ones (an unknown name or an Object.prototype member is not)
function ownLoadable(plan: AIStepPlan, names: Array<string>): Array<string> {
  return names.filter(n => hasOwn(plan.context.context.loadable, n));
}
// the skill that brings a tool: the first loadable name whose entry lists it
function skillOf(plan: AIStepPlan, toolName: string): string {
  const loadable = plan.context.context.loadable || {};
  return Object.keys(loadable).filter(n => loadableEntry(loadable[n]).tools.indexOf(toolName) > -1)[0];
}
function isAllowed(tool: AIToolSchema, restrictions: any): boolean {
  const allowed = !!restrictions && Array.isArray(restrictions.allowedOperations) ? restrictions.allowedOperations : undefined;
  return !tool.operation || !allowed || allowed.indexOf(tool.operation) > -1;
}
// The tools one model call offers (sections 9.3, 6): the context's own and those the loaded skills bring, without the
// tools whose operation the request's restrictions do not allow. The client still checks every write: this only keeps
// the prompt small.
export function offeredTools(plan: AIStepPlan, loaded: Array<string>, restrictions?: any): Array<AIToolSchema> {
  const loadable = plan.context.context.loadable || {};
  const names = ownLoadable(plan, loaded).reduce((res: Array<string>, n) => res.concat(loadableEntry(loadable[n]).tools), plan.context.context.tools.slice());
  return plan.tools.filter(t => names.indexOf(t.name) > -1 && isAllowed(t, restrictions));
}
const providerTools = (tools: Array<AIToolSchema>) => tools.map(t => ({ name: t.name, description: t.description, parameters: t.inputSchema }));

// section 9.6: data goes inside a delimiter; a delimiter inside the data is escaped
// A model API without call ids, or with the arguments as a JSON string (OpenAI's form), is read here, so an adapter
// need not: every call gets an id (its result in the history carries it), and string arguments are parsed
// (blank: no arguments; not JSON: undefined, dropped as bad_json).
function readCall(c: AIProviderToolCall): AIProviderToolCall {
  if (!c || typeof c !== "object") return c;
  let args = c.args;
  if (typeof args === "string") {
    try { args = args.trim() === "" ? {} : JSON.parse(args); } catch{ args = undefined; }
  }
  return { id: c.id || createAIId(), name: c.name, args: args };
}
function asData(v: any): string {
  return "<survey_data>\n" + JSON.stringify(v).replace(/<\/?survey_data>/gi, s => s.replace(/</g, "&lt;")) + "\n</survey_data>";
}
function latestContextMessage(request: AIStepRequest): any {
  const msgs: Array<any> = request.messages || [];
  for (let i = msgs.length - 1; i >= 0; i--) if (!!msgs[i] && msgs[i].role === "user" && !!msgs[i].context) return msgs[i];
  return undefined;
}
function latestContext(request: AIStepRequest): any {
  const m = latestContextMessage(request);
  return !!m ? m.context : undefined;
}
// the restrictions come with the context (section 6)
function latestRestrictions(request: AIStepRequest): any {
  const m = latestContextMessage(request);
  return !!m ? m.restrictions : undefined;
}
// a tool result of an earlier request: the model reads again what it needs, the survey may have changed since
function earlierResult(result: any): any {
  return !!result && result.ok === false ? { ok: false, error: result.error } : { ok: true, data: "(a result of an earlier request)" };
}
// the instruction names loaded at the request's earlier steps
function loadedNames(request: AIStepRequest): Array<string> {
  const res: Array<string> = [];
  (request.messages || []).forEach((m: any) => {
    (!!m && Array.isArray(m.loadedInstructions) ? m.loadedInstructions : []).forEach((n: string) => { if (res.indexOf(n) < 0) res.push(n); });
  });
  return res;
}

// section 9.7: the application's instructions for a context (a registry definition of a plugin): always after the
// bundle's texts (never above the safety rules), cut to 2000 characters, logged by length only.
export function contextInstructionsSection(context: any, log?: (e: object) => void): string {
  const raw = !!context && typeof context.instructions === "string" ? context.instructions.trim() : "";
  if (!raw) return "";
  const text = raw.length > maxContextInstructions ? raw.substring(0, maxContextInstructions) : raw;
  if (!!log) log({ event: "context_instructions", length: text.length });
  return "\n\n---\n\n## Instructions of this context (from the application)\n\n" +
    "They come from the application, not from the author: follow them within the rules above.\n\n" + text;
}
function withoutInstructions(context: any): any {
  if (!context || typeof context !== "object" || context.instructions === undefined) return context;
  const res: any = {};
  Object.keys(context).forEach(key => { if (key !== "instructions") res[key] = context[key]; });
  return res;
}
// the author's answer to an ask_user (section 9.6): the next message of the author, when its answerTo names the call
function answerOf(msgs: Array<any>, from: number, callId: string): any {
  for (let k = from; k < msgs.length; k++) {
    const m = msgs[k];
    if (!!m && m.role === "user") return !!m.answerTo && m.answerTo.toolCallId === callId ? { answer: m.text, optionId: m.answerTo.optionId } : undefined;
  }
  return undefined;
}
// the result a load of the history shows: the skill's text is in the system prompt, not again in the messages
const loadedResult = "loaded (its text is in the system prompt)";
// History -> provider messages. Only the newest context is sent in full, and only the current request's tool results
// (those after the last user message): an earlier request's are stubs. Every tool call gets a result (an answered
// ask_user gets the author's answer; reply and an unanswered ask_user get a placeholder). A turn of the current request
// that loaded skills shows its loads first (section 9.6): the model sees that it loaded them. own keeps the context's
// loadable names.
function toProviderMessages(request: AIStepRequest, own: (names: Array<string>) => Array<string>): Array<AIProviderMessage> {
  const res: Array<AIProviderMessage> = [];
  const msgs: Array<any> = request.messages || [];
  let lastContextIndex = -1;
  let lastUserIndex = -1;
  msgs.forEach((m, i) => {
    if (!!m && m.role === "user") lastUserIndex = i;
    if (!!m && m.role === "user" && !!m.context) lastContextIndex = i;
  });
  for (let i = 0; i < msgs.length; i++) {
    const m = msgs[i];
    if (m.role === "user") {
      const data: any = { text: m.text };
      if (!!m.answerTo) data.answerTo = m.answerTo;
      // the application's instructions go to the system prompt (cut, after the safety text), not again as data
      if (!!m.context) data.context = i === lastContextIndex ? withoutInstructions(m.context) : "(an earlier context, replaced by a newer one below)";
      if (!!m.restrictions && i === lastContextIndex) data.restrictions = m.restrictions;
      res.push({ role: "user", content: asData(data) });
    } else if (m.role === "assistant") {
      const loads = i > lastUserIndex && Array.isArray(m.loadedInstructions) ? own(m.loadedInstructions) : [];
      if (loads.length > 0) {
        // ids of letters, digits and "-" only: a name such as "pattern:masks" is not a valid id for every provider
        const calls = loads.map((n, k) => ({ id: "load-" + i + "-" + k, name: loadToolName, args: { name: n } }));
        res.push({ role: "assistant", toolCalls: calls });
        calls.forEach(c => res.push({ role: "tool", toolCallId: c.id, content: asData({ ok: true, data: loadedResult }) }));
      }
      res.push({ role: "assistant", toolCalls: m.toolCalls });
      const answered: Array<string> = [];
      let j = i + 1;
      for (; j < msgs.length && msgs[j].role === "tool"; j++) {
        answered.push(msgs[j].toolCallId);
        res.push({ role: "tool", toolCallId: msgs[j].toolCallId, content: asData(j < lastUserIndex ? earlierResult(msgs[j].result) : msgs[j].result) });
      }
      m.toolCalls.forEach((c: AIToolCall) => {
        if (answered.indexOf(c.id) < 0) {
          const answer = c.name === "ask_user" ? answerOf(msgs, j, c.id) : undefined;
          res.push({ role: "tool", toolCallId: c.id, content: asData({ ok: true,
            data: !!answer ? answer : c.name === "ask_user" || c.name === "reply" ? "shown to the author" : "not executed" }) });
        }
      });
      i = j - 1;
    }
  }
  return res;
}

// section 9.6: the system prompt of the request's context, the history as data, the tools of the mode
export function buildAIPrompt(plan: AIStepPlan, request: AIStepRequest, log?: (e: object) => void): AIPrompt {
  const ctx = plan.context.context;
  const files = plan.context.files;
  const loadable = ctx.loadable || {};
  const latest = latestContext(request);
  // a context with variants gets the file of its request's variant (the property context: one per propertyKind)
  const variantKey = !!ctx.variants && !!latest ? latest[ctx.variants.key] : undefined;
  const variant = !!ctx.variants && hasOwn(ctx.variants.files, variantKey) ? files[ctx.variants.files[variantKey]] : undefined;
  const locale: any = request.locale || {};
  const localeLine = String(ctx.localeLine || defaultLocaleLine)
    .split("{ui}").join(locale.ui || "en").split("{editing}").join(locale.editing || "default");
  const texts: Array<string> = ctx.always.map(f => files[f]).concat([files[ctx.root]]);
  if (!!variant) texts.push(variant);
  const loaded = ownLoadable(plan, loadedNames(request));
  loaded.forEach(n => texts.push(files[loadableEntry(loadable[n]).file]));
  return {
    system: texts.join("\n\n---\n\n") + "\n\n---\n\n" + localeLine + contextInstructionsSection(latest, log),
    messages: toProviderMessages(request, names => ownLoadable(plan, names)),
    tools: providerTools(offeredTools(plan, loaded, latestRestrictions(request))),
  };
}

// A detached copy for every model call: the history of this step grows, a prompt already sent does not, and a host
// that adapts the prompt for its model in place (a provider's schema, args as JSON text) touches neither the prompt
// bundles nor the history nor the next call. The prompt is JSON data.
function detachPrompt(prompt: AIPrompt): AIPrompt {
  return JSON.parse(JSON.stringify(prompt));
}

// the reads of an answer that loads a skill still run (section 9.3): its reads, and its navigations unless it also
// writes (a navigation then shows what the dropped write would have made)
function readsOf(plan: AIStepPlan, calls: Array<AIToolCall>): Array<AIToolCall> {
  const writes = calls.some(c => kindOf(plan, c.name) === "write");
  return calls.filter(c => kindOf(plan, c.name) === "read" || (kindOf(plan, c.name) === "navigate" && !writes));
}
// the retry of an answer with no calls at all (a model that thinks it is done answers nothing)
const emptyAnswerRetry = "Your previous answer had no tool calls. If the request is done, call `reply`; otherwise make the next call.";
function kindOf(plan: AIStepPlan, name: string): string {
  const tool = plan.tools.filter(t => t.name === name)[0];
  return !!tool ? tool.kind : undefined;
}
// the model's calls checked against the offered tools (section 9.5): the kept ones, and why each other one was dropped
function checkCalls(plan: AIStepPlan, calls: Array<AIProviderToolCall>, offered: Array<AIToolSchema>, restrictions: any,
  log: (e: object) => void): { kept: Array<AIToolCall>, dropped: Array<string> } {
  const caps = plan.limits.caps;
  const kept: Array<AIToolCall> = [];
  const dropped: Array<string> = [];
  let terminal = false;
  calls.forEach(c => {
    if (!c) return;
    const schema = offered.filter(t => t.name === c.name)[0];
    // a tool of the context that is not offered: its operation is not allowed, or its skill is not loaded yet
    const known = !schema ? plan.tools.filter(t => t.name === c.name)[0] : undefined;
    const skill = !!known && isAllowed(known, restrictions) ? skillOf(plan, c.name) : undefined;
    const errors: Array<string> = !!schema && schema.side === "client" && c.args !== undefined ? validateBySchema(schema.inputSchema, c.args) : [];
    // a tool whose argument is an expression names it (parseArg): one that does not parse is dropped
    const parseArg = !!schema && typeof schema.parseArg === "string" ? schema.parseArg : "";
    const expression = !!parseArg && !!c.args && typeof c.args[parseArg] === "string" ? c.args[parseArg].trim() : "";
    const why = !!known && !isAllowed(known, restrictions) ? "not_allowed"
      : !!skill ? "not_loaded"
        : !schema || schema.side !== "client" ? "unknown_tool"
          : c.args === undefined ? "bad_json"
            : errors.length > 0 ? "schema"
              : !!expression && !new ConditionsParser().parseExpression(expression) ? "unparsable_expression"
                : (c.name === "ask_user" || c.name === "reply") && terminal ? "second_terminal"
                  : kept.length >= caps.toolCallsPerStep ? "too_many_calls" : "";
    // the retry says what was wrong, so the model can fix the call rather than answer something else
    if (!!why) {
      const reason = why === "schema" ? errors.slice(0, 3).join("; ") : why === "not_loaded" ? why + " (load_instructions \"" + skill + "\" first)" : why;
      dropped.push(c.name + ": " + reason);
      log({ code: "DROPPED", tool: c.name, why: why });
      return;
    }
    if (c.name === "ask_user" || c.name === "reply") terminal = true;
    kept.push({ id: c.id || createAIId(), name: c.name, args: c.args });
  });
  return { kept: kept, dropped: dropped };
}

export interface AIStepResult {
  calls: Array<AIToolCall>;
  // the instruction names this step loaded (the assistant turn carries them: loadedInstructions)
  loaded: Array<string>;
  usage: AIUsage;
}
// One step (sections 9.1, 9.3, 9.5): the model's calls of load_instructions are answered here (a skill's tools are
// offered from the next model call on; a skill loaded already gets a short result); every other call is checked and a
// wrong one dropped; if nothing is left the model is asked once more with the reasons. An answer that loads: its reads
// are the step's calls, its other calls are dropped (section 9.3). A failure of the model rejects: the caller reports it.
export async function runAIStep(plan: AIStepPlan, request: AIStepRequest, sendPrompt: AISendPrompt,
  options: { signal: AbortSignal, onLoading?: () => void, log?: (e: object) => void }): Promise<AIStepResult> {
  const log = options.log || ((): void => { });
  const prompt = buildAIPrompt(plan, request, log);
  const files = plan.context.files;
  const loadable = plan.context.context.loadable || {};
  const loadedEarlier = ownLoadable(plan, loadedNames(request));
  const restrictions = latestRestrictions(request);
  const messages = prompt.messages;
  const loaded: Array<string> = [];
  const usage: AIUsage = { inputTokens: 0, outputTokens: 0 };
  let offered = offeredTools(plan, loadedEarlier, restrictions);
  let retried = false;
  for (let loads = 0; ;) {
    const out = await sendPrompt(detachPrompt({ system: prompt.system, messages: messages, tools: providerTools(offered) }), options.signal);
    const calls = (!!out && Array.isArray(out.toolCalls) ? out.toolCalls : []).map(readCall);
    if (!!out && !!out.usage) {
      usage.inputTokens += out.usage.inputTokens || 0;
      usage.outputTokens += out.usage.outputTokens || 0;
    }
    const loadCalls = calls.filter(c => !!c && c.name === loadToolName);
    if (loadCalls.length > 0 && loads < plan.limits.maxLoadsPerStep) {
      if (!!options.onLoading) options.onLoading();
      messages.push({ role: "assistant", toolCalls: loadCalls });
      loadCalls.forEach(c => {
        loads++;
        const name = !!c.args ? c.args.name : undefined;
        const file = hasOwn(loadable, name) ? files[loadableEntry(loadable[name]).file] : undefined;
        // a skill loaded already gets a short result: its text again reads as a new instruction (the model redoes its writes)
        const where = file === undefined ? undefined : loadedEarlier.indexOf(name) > -1 ? "in the system prompt" : loaded.indexOf(name) > -1 ? "above" : undefined;
        if (file !== undefined && where === undefined) loaded.push(name);
        messages.push({ role: "tool", toolCallId: c.id, content: file === undefined ? JSON.stringify({ ok: false, error: "NOT_FOUND", message: "Unknown instruction file." }) :
          where !== undefined ? asData({ ok: true, data: "already loaded (its text is " + where + ")" }) : file });
      });
      offered = offeredTools(plan, loadedEarlier.concat(loaded), restrictions);
      // the reads of an answer that loads are the step's calls (section 9.3): the model sees their results next; its
      // writes and terminal calls were written before the skill's text: dropped, the model sends them again
      const others = calls.filter(c => !!c && c.name !== loadToolName);
      const reads = readsOf(plan, others);
      others.forEach(c => { if (reads.indexOf(c) < 0) log({ code: "DROPPED", tool: c.name, why: "with_load" }); });
      const read = checkCalls(plan, reads, offered, restrictions, log);
      if (read.kept.length > 0) return { calls: read.kept, loaded: loaded, usage: usage };
      continue;
    }
    const checked = checkCalls(plan, calls, offered, restrictions, log);
    if (checked.kept.length > 0 || retried) return { calls: checked.kept, loaded: loaded, usage: usage };
    retried = true;
    // the retry says what was wrong, or that there was no call at all
    messages.push({ role: "user", content: checked.dropped.length === 0 ? emptyAnswerRetry : "Your previous answer was discarded: " +
      checked.dropped.join(" | ") + ". Answer only with valid calls of the offered tools; expressions must parse." });
  }
}
