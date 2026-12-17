// The public surface of "survey-core/ai": the SurveyJS AI protocol client. A separate entry point on purpose: AI is
// an optional part of survey-core, and a form without it loads none of this. entries/index.ts does not reference
// this file, and nothing under src/ outside src/plugins/ai/ imports from here.

export { aiProtocolVersion, aiClientMaxSteps } from "../src/plugins/ai/protocol/types";
export type {
  AIContextType, AIMode, AIClientInfo, AIStepRequest, AIStepMessage, AIStepUserMessage, AIStepAssistantMessage, AIStepToolResultMessage,
  AIToolCall, AIToolErrorCode, AIToolResult, AIErrorCode, AIErrorBody, AIServerStatusPhase, AIStreamEvent, AIValidationFinding, AIValidationResult,
} from "../src/plugins/ai/protocol/types";
export { parseSSE, parseSSEFrame } from "../src/plugins/ai/protocol/sse-parser";
export { AIStepClient, isAIAbortError } from "../src/plugins/ai/protocol/step-client";
export type { AIFetch, IAIStepClient } from "../src/plugins/ai/protocol/step-client";
export { AIAgentLoop, AIConversation, createAIId } from "../src/plugins/ai/protocol/agent-loop";
export type { IAIToolExecutor, IAIAgentLoopOptions, AIRequestOutcome } from "../src/plugins/ai/protocol/agent-loop";
export { SurveyAIPlugin } from "../src/plugins/ai/survey-ai-plugin";
export type { ISurveyAIPluginOptions } from "../src/plugins/ai/survey-ai-plugin";
export type { AIRequestSendingEvent, AIPromptEvent, AIPromptCallbackAnswer, IAIRequestHost } from "../src/plugins/ai/ai-events";
// onPrompt as a promise: Survey Creator's AI plugin raises its own onPrompt with it
export { AIPromptEventBase } from "../src/plugins/ai/ai-prompt-event";
// A Filter Control's part of the protocol (Survey Creator's AI plugin writes a preset's filter with it)
export {
  buildFilterProtocolContext, FilterAIToolExecutor, toFilterAIResult, filterProposeToolName, FilterAIProtocolRequest,
} from "../src/plugins/ai/filter/filter-ai-protocol";
export type { AIFilterContext } from "../src/plugins/ai/filter/filter-ai-protocol";
// The step core: the AI server (survey-ai-server) and the browser build the same prompt and check the calls the same way
export { negotiateProtocol, toolsFor, prepareAIStep, offeredTools, buildAIPrompt, runAIStep, contextInstructionsSection, maxContextInstructions } from "../src/plugins/ai/service/step";
export type { AIStepPlan, AIStepPreparation, AIStepResult } from "../src/plugins/ai/service/step";
export { mergeAIPrompts } from "../src/plugins/ai/service/prompt-merge";
export { AILocalStepClient } from "../src/plugins/ai/service/local-step-client";
export type { AILocalSendPrompt } from "../src/plugins/ai/service/local-step-client";
export { validateBySchema } from "../src/plugins/ai/service/schema";
export type {
  AIToolSchema, AILoadable, AIPromptLimits, AIPromptContext, AIPromptBundle, AIMergedContext, AIPromptSet, AIProviderTool, AIProviderToolCall,
  AIProviderMessage, AIPrompt, AIUsage, AIPromptAnswer, AISendPrompt,
} from "../src/plugins/ai/service/prompt-types";

import { checkLibraryVersion } from "survey-core";
export let Version: string;
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
//@ts-ignore
Version = `${process.env.VERSION}`;
// survey-core is external here, so the two halves are separate files that must match.
checkLibraryVersion(Version, "survey-core-ai");
