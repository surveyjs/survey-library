import type { SurveyModel } from "survey-core";
import { getSurveyAsyncReasonText, ISurveyBusyState, waitForSurveyOperations } from "../utils/survey-async";
import { IInterviewRejection, InterviewErrorCodes, createRejection } from "./interview-errors";

// The model may still be running when a call returns: choicesByUrl, asynchronous validators and
// expression functions, server validation, an asynchronous onCompleting. An item read mid-request
// is wrong, not slow (an empty choice list), so every mutating call settles here before it reads
// the state it returns. The waiting and its default budget (the tester's asyncTimeout) live in
// src/utils/survey-async.ts, which the tester shares.
export async function settle(survey: SurveyModel, timeout?: number): Promise<void> {
  const result = await waitForSurveyOperations(survey, timeout);
  if (result.status === "timedOut") throw createTimeoutError(result.busy, result.timeout);
}

function createTimeoutError(busy: ISurveyBusyState, timeout: number): IInterviewRejection {
  const error = createRejection(InterviewErrorCodes.asyncTimeout, "The survey was still running an " +
    "asynchronous operation " + timeout + "ms after the interview asked it to settle: " +
    getSurveyAsyncReasonText(busy) + ". The interview stops here: what it would describe is the state before the " +
    "operation landed. Raise the \"timeout\" option if the operation needs longer, or pass 0 not to wait at all.");
  error.reason = busy.reason;
  if (!!busy.names) error.names = busy.names;
  if (!!busy.urls) error.urls = busy.urls;
  return error;
}
