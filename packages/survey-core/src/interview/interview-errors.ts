import type { IInterviewError, IInterviewItem } from "./interview-types";

// Every error the interview raises itself, in one frozen table. A host localizes on the code, the
// way it localizes on SurveyLintReasons: the message is English prose meant for a developer or for
// an agent's next turn, and it may be reworded; the code may not be renamed. Errors that come from
// the model - a failed validator, a required input - carry no code at all: their message is already
// the localized text the rendered UI shows for the same error.
export const InterviewErrorCodes = Object.freeze({
  nothingToAnswer: "nothingToAnswer",
  unknownQuestion: "unknownQuestion",
  notAskable: "notAskable",
  notAChoice: "notAChoice",
  notANumber: "notANumber",
  badAction: "badAction",
  requiredCannotSkip: "requiredCannotSkip",
  invalidCannotSkip: "invalidCannotSkip",
  completionBlocked: "completionBlocked",
  surveyCompleted: "surveyCompleted",
  startPageIncomplete: "startPageIncomplete",
  badAddress: "badAddress",
  cannotAdd: "cannotAdd",
  cannotRemove: "cannotRemove",
  badFormat: "badFormat",
  tooLong: "tooLong",
  tooManyChoices: "tooManyChoices",
  asyncTimeout: "asyncTimeout",
});

// The codes above that reject a call rather than appear in its errors - startPageIncomplete and
// asyncTimeout - travel on the Error itself, with what the rejection was about.
export interface IInterviewRejection extends Error {
  code: string;
  // asyncTimeout: the kind of operation the model was still running (SurveyAsyncOperationType)
  reason?: string;
  // asyncTimeout: the questions or expression owners still running; startPageIncomplete: the
  // start-page questions with an error
  names?: Array<string>;
  // asyncTimeout, "webChoices" only: the requests that have not answered
  urls?: Array<string>;
}

export function createRejection(code: string, message: string): IInterviewRejection {
  const error = <IInterviewRejection>new Error(message);
  error.code = code;
  return error;
}

// An error the interview raises has no address to point at when it is about the interview as a
// whole and not about one input: "there is nothing left to answer" is true of the survey.
const NO_TARGET = "";

// A value as a message names it. JSON form, so that the type stays visible: the string "5" and the
// number 5 are different answers, and a message that prints both as 5 hides the very mistake the
// reader is looking for. The same rule as the linter's quoteValue.
function quoteValue(value: any): string {
  const res = JSON.stringify(value);
  return res === undefined ? String(value) : res;
}

function quoteValues(values: Array<any>): string {
  return values.map(quoteValue).join(", ");
}

export function nothingToAnswerError(): IInterviewError {
  return {
    name: NO_TARGET,
    message: "There is nothing left to answer: every input that can be asked is answered and valid. " +
      "Call complete() to finish the survey.",
    code: InterviewErrorCodes.nothingToAnswer,
  };
}

export function unknownQuestionError(name: string, known: Array<string>): IInterviewError {
  return {
    name: name,
    message: "There is no input named " + quoteValue(name) + " to answer. The inputs the survey is " +
      "asking for now are: " + (known.length > 0 ? quoteValues(known) : "none") + ".",
    code: InterviewErrorCodes.unknownQuestion,
  };
}

// One code, three reasons. "dataSource" is a dynamic container whose records a data source owns, and
// anything inside it.
type InterviewNotAskableReason = "disabled" | "unsupported" | "dataSource";

const NOT_ASKABLE_REASONS: { [reason: string]: string } = {
  disabled: "an \"enableIf\" expression turned it off, and it takes an answer again once that expression turns true",
  unsupported: "its value can only be produced through the question's own UI - a file to upload, a signature to draw",
  dataSource: "its entries belong to a data source, which the interview does not read or write",
};

// The reason an unsupported item gives: the one its record names, or none at all - a file, a signature.
export function getUnsupportedReason(item: IInterviewItem): InterviewNotAskableReason {
  return item.reason || "unsupported";
}

export function notAskableError(name: string, reason: InterviewNotAskableReason): IInterviewError {
  return {
    name: name,
    message: "The input " + quoteValue(name) + " cannot be answered: " + NOT_ASKABLE_REASONS[reason] + ".",
    code: InterviewErrorCodes.notAskable,
  };
}

// "isDisabled": the value is one of the question's choices, and a choicesEnableIf has turned it off.
// "matches": the value differs from several choices only in case or surrounding spaces, so it names
// none of them.
export function notAChoiceError(name: string, value: any, choices: Array<any>, isDisabled?: boolean,
  matches?: Array<any>): IInterviewError {
  let why = isDisabled === true
    ? " is a choice of " + quoteValue(name) + " that is disabled now"
    : " is not among the choices of " + quoteValue(name);
  if (!!matches && matches.length > 1) {
    why = " matches several choices of " + quoteValue(name) + " that differ only in case or spaces (" +
      quoteValues(matches) + "); send one of them exactly";
  }
  return {
    name: name,
    message: "The value " + quoteValue(value) + why + ". Available choices: " +
      (choices.length > 0 ? quoteValues(choices) : "none") + ".",
    code: InterviewErrorCodes.notAChoice,
  };
}

export function notANumberError(name: string, value: any): IInterviewError {
  return {
    name: name,
    message: "The input " + quoteValue(name) + " takes a number, and the value is " + quoteValue(value) + ".",
    code: InterviewErrorCodes.notANumber,
  };
}

// "expected" says what the input takes, in the words of its own format: "a \"YYYY-MM-DD\" string",
// "text that fills the \"999\" pattern mask". "stored" is what the input would make of the value - a
// mask that truncates 1.005 to 1, or writes "1'234.50 CHF" as "1'234.5 CHF" - when it makes anything.
export function badFormatError(name: string, value: any, expected: string, stored?: any): IInterviewError {
  const storedText = stored !== undefined && stored !== null && stored !== "" ?
    ", which the input would store as " + quoteValue(stored) : "";
  return {
    name: name,
    message: "The input " + quoteValue(name) + " takes " + expected + ", and the value is " + quoteValue(value) +
      storedText + ".",
    code: InterviewErrorCodes.badFormat,
  };
}

export function tooLongError(name: string, maxLength: number, length: number): IInterviewError {
  return {
    name: name,
    message: "The input " + quoteValue(name) + " accepts at most " + maxLength + " character(s), and the value has " +
      length + ".",
    code: InterviewErrorCodes.tooLong,
  };
}

export function tooManyChoicesError(name: string, maxCount: number, count: number): IInterviewError {
  return {
    name: name,
    message: "The input " + quoteValue(name) + " allows at most " + maxCount + " selected choice(s), and the value has " +
      count + ".",
    code: InterviewErrorCodes.tooManyChoices,
  };
}

export function badActionError(name: string, action: any): IInterviewError {
  return {
    name: name,
    message: "The input " + quoteValue(name) + " takes a value, and it was given the action " +
      quoteValue(action) + ". Actions belong to the summary step of a dynamic panel or a dynamic " +
      "matrix, which is the only item that offers them.",
    code: InterviewErrorCodes.badAction,
  };
}

// One code for every way an answer to a summary step can be wrong, because they are one statement to
// the caller: the step lists the entries of a container and the four things that can be done to it.
const SUMMARY_ACTIONS = "\"add\", \"remove\" and \"edit\" with an \"index\", and \"done\"";

export function notAnActionError(name: string): IInterviewError {
  return {
    name: name,
    message: "The item " + quoteValue(name) + " is the summary step of a dynamic container: it takes an " +
      "action object, not a value. The actions are " + SUMMARY_ACTIONS + ".",
    code: InterviewErrorCodes.badAction,
  };
}

export function unknownActionError(name: string, action: any): IInterviewError {
  return {
    name: name,
    message: "The summary step " + quoteValue(name) + " has no action " + quoteValue(action) + ". Its " +
      "actions are " + SUMMARY_ACTIONS + ".",
    code: InterviewErrorCodes.badAction,
  };
}

export function badActionIndexError(name: string, action: string, index: any, count: number): IInterviewError {
  return {
    name: name,
    message: "The action " + quoteValue(action) + " on " + quoteValue(name) + " needs the \"index\" of an " +
      "entry, and it was given " + quoteValue(index) + ". " + (count > 0
      ? "The entries are numbered 0 to " + (count - 1) + "."
      : "There are no entries yet; \"add\" makes one."),
    code: InterviewErrorCodes.badAction,
  };
}

// The address grammar refused the text, or an index named an entry that does not exist. The second
// is not "unknown": the address is well formed and the entry can be brought into being, and the way
// to do that is the "add" action of the container's summary step.
export function badAddressError(name: string): IInterviewError {
  return {
    name: typeof name === "string" ? name : "",
    message: "The address " + quoteValue(name) + " does not name an input of this survey. An address is " +
      "a question name, optionally followed by the entry and the input inside it: \"medications[0].dose\", " +
      "\"matrix.row1.column1\", \"contact.email\". An index counts the entries that exist now - a new one " +
      "is added through the \"add\" action of the container's summary step.",
    code: InterviewErrorCodes.badAddress,
  };
}

export function cannotAddError(name: string): IInterviewError {
  return {
    name: name,
    message: "No entry can be added to " + quoteValue(name) + " right now: it has reached its maximum " +
      "count, or adding is turned off for it.",
    code: InterviewErrorCodes.cannotAdd,
  };
}

export function cannotRemoveError(name: string, index: number): IInterviewError {
  return {
    name: name,
    message: "The entry " + index + " of " + quoteValue(name) + " cannot be removed: it offers no remove " +
      "action. Removing is turned off for it, or it would fall below its minimum count.",
    code: InterviewErrorCodes.cannotRemove,
  };
}

export function requiredCannotSkipError(name: string): IInterviewError {
  return {
    name: name,
    message: "The input " + quoteValue(name) + " is required, so it cannot be skipped. It stays the " +
      "current input until it is answered.",
    code: InterviewErrorCodes.requiredCannotSkip,
  };
}

// A skip keeps the value (skip means "move on", not "erase"), and an input with an error is current
// whatever the skipped set says, so a skip that went through would change nothing and hand back the
// same item - a consumer that skips its way forward would spin on it.
export function invalidCannotSkipError(name: string): IInterviewError {
  return {
    name: name,
    message: "The input " + quoteValue(name) + " has an error, so it cannot be skipped: a skip keeps the " +
      "value it holds, and that value would still block complete(). Correct the value, or clear it by " +
      "answering null, and then skip. It stays the current input.",
    code: InterviewErrorCodes.invalidCannotSkip,
  };
}

export function completionBlockedError(): IInterviewError {
  return {
    name: NO_TARGET,
    message: "A handler of \"onCompleting\" refused the completion, so the survey is still running. " +
      "The handler knows why; the interview only sees that it said no.",
    code: InterviewErrorCodes.completionBlocked,
  };
}

export function surveyCompletedError(): IInterviewError {
  return {
    name: NO_TARGET,
    message: "The survey is completed. Its answers are still readable through survey.data and " +
      "describe(), and nothing more can be answered, skipped or completed.",
    code: InterviewErrorCodes.surveyCompleted,
  };
}
