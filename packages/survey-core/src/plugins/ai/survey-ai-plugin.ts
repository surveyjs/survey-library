import { EventBase } from "survey-core";
import type { FilterAIRequest, IFilterAIRequestOwner, ISurveyAIPlugin, Question, SurveyModel } from "survey-core";
import { AIStepClient, IAIStepClient } from "./protocol/step-client";
import { FilterAIProtocolRequest } from "./filter/filter-ai-protocol";
import { AILocalStepClient } from "./service/local-step-client";
import { mergeAIPrompts } from "./service/prompt-merge";
import type { AIPromptBundle, AIPromptSet } from "./service/prompt-types";
import { AIRequestSendingEvent, IAIRequestHost } from "./ai-events";
import { AIPromptEventBase } from "./ai-prompt-event";

export interface ISurveyAIPluginOptions {
  // the AI server (survey-ai-server): it builds the prompts, the survey sends only its contexts
  serviceUrl?: string;
  // the prompts (survey-core/ai-prompts): the survey builds them and onPrompt sends them; they win over serviceUrl
  prompts?: AIPromptBundle | Array<AIPromptBundle>;
}

// The AI of a survey (survey-core/ai): it puts itself on the survey (survey.aiPlugin), and the survey's Filter
// Controls ask AI through it - the AI server of serviceUrl, or the application's model through onPrompt with the
// prompts built here. A form without it loads no AI code.
export class SurveyAIPlugin implements ISurveyAIPlugin, IAIRequestHost {
  // Raised before every step sent to the AI server: add the application's headers, or cancel the step.
  public onRequestSending: EventBase<SurveyAIPlugin, AIRequestSendingEvent> = new EventBase<SurveyAIPlugin, AIRequestSendingEvent>();
  public readonly serviceUrl: string;
  private promptEvent: AIPromptEventBase<SurveyAIPlugin> = new AIPromptEventBase<SurveyAIPlugin>();
  private promptSet: AIPromptSet;
  private isDisposed: boolean = false;

  constructor(public survey: SurveyModel, options?: ISurveyAIPluginOptions) {
    const opts: ISurveyAIPluginOptions = options || {};
    this.serviceUrl = opts.serviceUrl || "";
    // a mistake in the bundles is the developer's: it shows at once, not at the first request
    if (!!opts.prompts)this.promptSet = mergeAIPrompts(opts.prompts);
    survey.aiPlugin = this;
  }
  // Raised with the prompt of every step when the plugin has prompts: send it to a model and pass the model's tool
  // calls (or an error text) to callback. Without a handler the survey offers no AI.
  public get onPrompt(): AIPromptEventBase<SurveyAIPlugin> {
    return this.promptEvent;
  }
  public get isLocal(): boolean {
    return !!this.promptSet;
  }
  public isFilterAIAvailable(): boolean {
    if (this.isDisposed) return false;
    return this.isLocal ? !this.promptEvent.isEmpty : !!this.serviceUrl;
  }
  public createFilterAIRequest(owner: IFilterAIRequestOwner & Question): FilterAIRequest {
    return new FilterAIProtocolRequest(owner, this);
  }
  public createStepClient(): IAIStepClient {
    if (this.isLocal) return new AILocalStepClient(this.promptSet, (prompt, request, signal) => this.promptEvent.send(this, prompt, request, signal));
    return new AIStepClient(this.serviceUrl);
  }
  public fireRequestSending(options: AIRequestSendingEvent): void {
    this.onRequestSending.fire(this, options);
  }
  public dispose(): void {
    this.isDisposed = true;
    if (this.survey.aiPlugin === this)this.survey.aiPlugin = undefined;
    this.onRequestSending.clear();
    this.promptEvent.clear();
  }
}
