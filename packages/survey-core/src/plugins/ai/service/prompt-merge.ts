import type { AILoadable, AIMergedContext, AIPromptBundle, AIPromptLimits, AIPromptSet, AIToolSchema } from "./prompt-types";

const loadToolName = "load_instructions";

// Checks the prompt bundles and merges them: a context type is one bundle's, every file and tool a context names is
// in its own bundle, and the protocol versions are those all bundles speak. A mistake throws: it is the developer's.
export function mergeAIPrompts(bundles: AIPromptBundle | Array<AIPromptBundle>): AIPromptSet {
  const list: Array<AIPromptBundle> = Array.isArray(bundles) ? bundles : [bundles];
  if (list.length === 0 || list.some(b => !b || typeof b !== "object")) throw new Error("SurveyJS AI: no prompt bundle.");
  let protocol: Array<string> = list[0].protocol.slice();
  const contexts: { [contextType: string]: AIMergedContext } = {};
  list.forEach(bundle => {
    protocol = protocol.filter(v => bundle.protocol.indexOf(v) > -1);
    const tools = withLoadableNames(bundle);
    Object.keys(bundle.contexts).forEach(type => {
      if (Object.prototype.hasOwnProperty.call(contexts, type)) {
        throw new Error("SurveyJS AI: the context \"" + type + "\" is in the bundles " + contexts[type].bundle + " and " + bundle.name + ".");
      }
      const ctx = bundle.contexts[type];
      const loadable = ctx.loadable || {};
      const variants = !!ctx.variants ? Object.keys(ctx.variants.files).map(k => ctx.variants.files[k]) : [];
      const loads = Object.keys(loadable).map(k => loadableEntry(loadable[k]));
      [ctx.root].concat(ctx.always, loads.map(l => l.file), variants).forEach(file => {
        if (typeof bundle.files[file] !== "string") throw new Error("SurveyJS AI: the context \"" + type + "\" of " + bundle.name + " misses the file " + file + ".");
      });
      // its own tools and the tools its skills bring
      loads.reduce((names: Array<string>, l) => names.concat(l.tools), ctx.tools.slice()).forEach(name => {
        if (!Object.keys(tools).some(v => tools[v].some(t => t.name === name))) {
          throw new Error("SurveyJS AI: the context \"" + type + "\" of " + bundle.name + " misses the tool " + name + ".");
        }
      });
      contexts[type] = { bundle: bundle.name, context: ctx, files: bundle.files, tools: tools, limits: contextLimits(bundle.limits, ctx.limits) };
    });
  });
  if (protocol.length === 0) throw new Error("SurveyJS AI: the prompt bundles share no protocol version.");
  return { protocol: protocol, contexts: contexts };
}

// a loadable name's file and the tools it brings (a plain file brings none)
export function loadableEntry(entry: AILoadable): { file: string, tools: Array<string> } {
  return typeof entry === "string" ? { file: entry, tools: [] } : { file: entry.file, tools: (entry.tools || []).slice() };
}

// a context may raise its bundle's limits (the survey assistant: more steps and calls per step)
function contextLimits(limits: AIPromptLimits, own: { maxSteps?: number, maxLoadsPerStep?: number, caps?: { [name: string]: number } }): AIPromptLimits {
  const o = own || {};
  return {
    maxSteps: o.maxSteps !== undefined ? o.maxSteps : limits.maxSteps,
    maxLoadsPerStep: o.maxLoadsPerStep !== undefined ? o.maxLoadsPerStep : limits.maxLoadsPerStep,
    caps: Object.assign({}, limits.caps, o.caps || {}),
  };
}

// load_instructions lists every name the bundle's contexts may load; a step accepts only those of its own context
function withLoadableNames(bundle: AIPromptBundle): { [version: string]: Array<AIToolSchema> } {
  const names: Array<string> = [];
  Object.keys(bundle.contexts).forEach(type => Object.keys(bundle.contexts[type].loadable || {}).forEach(n => {
    if (names.indexOf(n) < 0) names.push(n);
  }));
  const res: { [version: string]: Array<AIToolSchema> } = {};
  Object.keys(bundle.tools).forEach(v => {
    res[v] = bundle.tools[v].map(t => {
      if (t.name !== loadToolName) return t;
      const copy: AIToolSchema = JSON.parse(JSON.stringify(t));
      copy.inputSchema.properties.name.enum = names;
      return copy;
    });
  });
  return res;
}
