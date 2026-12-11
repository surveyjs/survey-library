import { expressionGuideSections, expressionGuideVersion, getExpressionFunctions } from "survey-core";
import type { AIPromptBundle, AIToolSchema } from "../service/prompt-types";
import { filterGuideSections, renderExpressionSyntax, renderFilterFunctions } from "./render";
import filterRoot from "./contexts/filter/root.md?raw";
import filterSafety from "./contexts/filter/safety.md?raw";
import askUserTool from "./tools/1.0/ask_user.json?raw";
import proposeFilterTool from "./tools/1.0/propose_filter.json?raw";
import replyTool from "./tools/1.0/reply.json?raw";

// git may check a text out with CRLF line ends: the prompt is the same on every platform
const lf = (text: string): string => text.replace(/\r\n/g, "\n");
const toolOf = (text: string): AIToolSchema => JSON.parse(text);

// The prompts of survey-core's AI features - the Filter Control's "filter" context - for survey-ai-server's
// createAIHandler({ prompts }) and for SurveyAIPlugin({ prompts }). The expression syntax and the function list are
// rendered from this survey-core's parser-tested guide and its built-in functions. The tools are in the order of
// their file names, as the AI server's bundle had them.
export const surveyCorePrompts: AIPromptBundle = {
  name: "survey-core",
  protocol: ["1.0"],
  files: {
    "contexts/filter/root.md": lf(filterRoot),
    "contexts/filter/safety.md": lf(filterSafety),
    "contexts/filter/expression-syntax.md": renderExpressionSyntax(
      expressionGuideSections.filter(s => filterGuideSections.indexOf(s.title) > -1), expressionGuideVersion),
    "contexts/filter/functions.md": renderFilterFunctions(getExpressionFunctions()),
  },
  tools: { "1.0": [toolOf(askUserTool), toolOf(proposeFilterTool), toolOf(replyTool)] },
  contexts: {
    filter: {
      root: "contexts/filter/root.md",
      always: ["contexts/filter/safety.md", "contexts/filter/expression-syntax.md", "contexts/filter/functions.md"],
      loadable: {},
      tools: ["propose_filter", "ask_user", "reply"],
      localeLine: "The UI locale is \"{ui}\"; the survey locale is \"{editing}\".",
      limits: { maxSteps: 6 },
    },
  },
  limits: {
    maxSteps: 8,
    maxLoadsPerStep: 3,
    caps: {
      userText: 2000, messages: 60, toolResultBytes: 16384, requestBytes: 262144, replyText: 3000, askQuestion: 300, askOptions: 6,
      askOptionLabel: 120, setPropertyValue: 4000, toolCallsPerStep: 4,
    },
  },
};
