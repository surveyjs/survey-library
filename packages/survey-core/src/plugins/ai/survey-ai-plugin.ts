import { EventBase } from "survey-core";
import type { FilterAIRequest, IFilterAIRequestOwner, ISurveyAIPlugin, Question, SurveyModel } from "survey-core";
import { AIStepClient, IAIStepClient } from "./protocol/step-client";
import { FilterAIProtocolRequest } from "./filter/filter-ai-protocol";
import { AIRequestSendingEvent, IAIRequestHost } from "./ai-events";

export interface ISurveyAIPluginOptions {
  // the AI server (survey-ai-server): it builds the prompts, the survey sends only its contexts
  serviceUrl?: string;
}

// The AI of a survey (survey-core/ai): it puts itself on the survey (survey.aiPlugin), and the survey's Filter
// Controls ask AI through it. A form without it loads no AI code.
export class SurveyAIPlugin implements ISurveyAIPlugin, IAIRequestHost {
  // Raised before every step sent to the AI server: add the application's headers, or cancel the step.
  public onRequestSending: EventBase<SurveyAIPlugin, AIRequestSendingEvent> = new EventBase<SurveyAIPlugin, AIRequestSendingEvent>();
  public readonly serviceUrl: string;
  private isDisposed: boolean = false;

  constructor(public survey: SurveyModel, options?: ISurveyAIPluginOptions) {
    const opts: ISurveyAIPluginOptions = options || {};
    this.serviceUrl = opts.serviceUrl || "";
    survey.aiPlugin = this;
  }
  public isFilterAIAvailable(): boolean {
    return !this.isDisposed && !!this.serviceUrl;
  }
  public createFilterAIRequest(owner: IFilterAIRequestOwner & Question): FilterAIRequest {
    return new FilterAIProtocolRequest(owner, this);
  }
  public createStepClient(): IAIStepClient {
    return new AIStepClient(this.serviceUrl);
  }
  public fireRequestSending(options: AIRequestSendingEvent): void {
    this.onRequestSending.fire(this, options);
  }
  public dispose(): void {
    this.isDisposed = true;
    if (this.survey.aiPlugin === this)this.survey.aiPlugin = undefined;
    this.onRequestSending.clear();
  }
}
