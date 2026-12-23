import type { SurveyModel } from "survey-core";
import type { IQuestionDescription } from "./question-description";

// The public surface of survey-core/interview. Nothing the SurveyModel can express appears in the
// options: data, locale, variables, providers and events are set on the model by its owner before
// it is handed over.
export interface IInterviewOptions {
  // milliseconds to wait for getRunningAsyncOperations() to drain; 0 = do not wait
  timeout?: number;
}

// An item the interviewee can be asked: one single input of the model's inputPerPage mode. "name"
// is the address; the description fields come from question-description.ts.
export interface IInterviewItem extends IQuestionDescription {
  name: string;
  // nested input: the model's localized entry title ("Panel 2", "Row 1", a row name)
  entry?: string;
  // a dynamic container's summary step
  summary?: IInterviewSummary;
  // next to unsupported: "dataSource" is a dynamic container whose records a data source owns, which
  // the interview does not support yet. No reason at all says nothing ever will: a file to upload, a
  // signature to draw.
  reason?: "dataSource";
  // the current item's first error text, if any
  error?: string;
}

export interface IInterviewSummary {
  // one per entry the container holds now; absent when it holds none, and then noEntriesText says so
  entries?: Array<{ index: number, title: string, canRemove: boolean }>;
  canAdd: boolean;
  // the model's localized add-button text, when canAdd
  addText?: string;
  // the container's own localized "no entries yet" line, when it holds none
  noEntriesText?: string;
}

// What answer() accepts for a summary step, instead of a value.
export interface IInterviewAction {
  action: "add" | "remove" | "edit" | "done";
  // remove / edit
  index?: number;
}

export interface IInterviewError {
  name: string;
  message: string;
  // present only for errors the interview raises itself (InterviewErrorCodes)
  code?: string;
}

export interface IInterviewChanges {
  becameVisible: Array<string>;
  becameHidden: Array<string>;
  becameRequired: Array<string>;
}

// Where the interview stands: plain data, so a host sends it on with JSON.stringify.
export interface IInterviewDescription {
  // the survey's processedTitle, "" when it has none
  title: string;
  progress: { answered: number, remainingRequired: number };
  // address -> value, in item order; {} when nothing is answered
  answered: { [address: string]: any };
  // null = nothing left to ask
  current: IInterviewItem | null;
}

export interface IInterviewResult extends IInterviewDescription, IInterviewChanges {
  errors: Array<IInterviewError>;
}

export interface IInterviewCompleteResult {
  completed: boolean;
  errors: Array<IInterviewError>;
  data: any;
  completedHtml: string;
}

export interface IInterview {
  readonly survey: SurveyModel;
  current(): IInterviewItem | null;
  describe(): IInterviewDescription;
  answer(value: any): Promise<IInterviewResult>;
  answer(name: string, value: any): Promise<IInterviewResult>;
  skip(): Promise<IInterviewResult>;
  complete(): Promise<IInterviewCompleteResult>;
}
