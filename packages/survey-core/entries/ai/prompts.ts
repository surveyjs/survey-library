// The public surface of "survey-core/ai/prompts": the texts and tool schemas of survey-core's AI features, data
// only. An AI server (survey-ai-server) and a browser that builds the prompts itself (SurveyAIPlugin({ prompts }))
// import it; a form whose prompts the AI server builds loads none of it. entries/index.ts does not reference this file.

export { surveyCorePrompts } from "../../src/plugins/ai/prompts/survey-core-prompts";
export { renderExpressionSyntax, renderFilterFunctions, filterGuideSections } from "../../src/plugins/ai/prompts/render";
export type { AILoadable, AIPromptBundle, AIPromptContext, AIPromptLimits, AIToolSchema } from "../../src/plugins/ai/service/prompt-types";

import { checkLibraryVersion } from "survey-core";
export let Version: string;
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
//@ts-ignore
Version = `${process.env.VERSION}`;
checkLibraryVersion(Version, "survey-core-ai-prompts");
