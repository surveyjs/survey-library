// The public surface of "survey-core/ai/adapters": the neutral prompt { system, messages, tools } (onPrompt's prompt, an
// AI server's provider input) in the terms of a model API, and its answer back, for Anthropic Messages, OpenAI Chat
// Completions and the OpenAI Responses API. Pure functions: no network, no keys, no SDK. A separate entry, so code for
// particular model APIs reaches only the applications that import it: survey-core/ai does not.

export { toAnthropicRequest, fromAnthropicResponse } from "../../src/plugins/ai/adapters/anthropic";
export type { AIAnthropicRequest } from "../../src/plugins/ai/adapters/anthropic";
export { toOpenAIChatRequest, fromOpenAIChatResponse } from "../../src/plugins/ai/adapters/openai-chat";
export type { AIOpenAIChatRequest } from "../../src/plugins/ai/adapters/openai-chat";
export { toOpenAIResponsesRequest, fromOpenAIResponsesResponse } from "../../src/plugins/ai/adapters/openai-responses";
export type { AIOpenAIResponsesRequest } from "../../src/plugins/ai/adapters/openai-responses";
export type { AIAdapterAnswer } from "../../src/plugins/ai/adapters/adapter-answer";

import { checkLibraryVersion } from "survey-core";
export let Version: string;
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
//@ts-ignore
Version = `${process.env.VERSION}`;
checkLibraryVersion(Version, "survey-core-ai-adapters");
