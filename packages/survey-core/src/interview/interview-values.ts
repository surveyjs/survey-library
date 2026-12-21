import { Helpers, QuestionCheckboxModel, QuestionTextBase, QuestionTextModel, settings } from "survey-core";
import type { Question } from "survey-core";
import type { IInterviewError, IInterviewItem } from "./interview-types";
import { isAction } from "./interview-summary";
import { getMaskValueFormat } from "./question-description";
import {
  badActionError, badFormatError, notAChoiceError, notANumberError, tooLongError, tooManyChoicesError,
} from "./interview-errors";

// The pre-checks of a value, run by every answer() before anything reaches the model. An error means
// nothing was written.

export interface IPreparedValue {
  value?: any;
  comment?: string;
  hasComment?: boolean;
  error?: IInterviewError;
}

// The checks the model cannot make. It accepts any value a caller assigns - what keeps a respondent
// from entering an impossible one is the UI: a list of choices, a numeric field, a date picker, an
// input mask, a text box that stops at maxLength, check boxes that stop at maxSelectedChoices. A
// text consumer has none of them, so the same mistakes are caught here, each with a code the
// consumer can act on, and nothing is written when one of them fires. The tester's
// checkValueEnterable exists for the same reason (src/tester/test-commands.ts); neither imports the
// other. The question's value before the write is the stored one: a choice that is disabled now is
// still accepted where it is already selected.
export function prepareValue(item: IInterviewItem, question: Question, address: string, value: any): IPreparedValue {
  if (isAction(value)) {
    return { error: badActionError(address, value.action) };
  }
  const res: IPreparedValue = { value: value };
  if (!!item.comment && isCommentValue(value)) {
    res.value = value.value;
    res.comment = value.comment;
    res.hasComment = true;
  }
  // A voice consumer says "Dog" for a checkbox and means ["Dog"]. Wrapping is silent: there is no
  // other reading of a scalar for a question whose value is an array.
  if (item.valueType === "array" && res.value !== undefined && res.value !== null &&
    !Array.isArray(res.value)) {
    res.value = [res.value];
  }
  const matched = matchChoices(item, address, res.value, question.value);
  if (!!matched.error) return { error: matched.error };
  res.value = matched.value;
  const error = checkNumber(item, address, res.value) || checkEnterable(question, address, res.value);
  if (!!error) return { error: error };
  return res;
}

function isCommentValue(value: any): boolean {
  return isPlainObject(value) && value.value !== undefined && typeof value.comment === "string";
}

function isPlainObject(value: any): boolean {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

// Only when the set can be enumerated: choices that are still loading from a web service, or that a
// lazy-loading dropdown fetches page by page, are described as choicesUnknown and nothing is checked
// against them. "other" and "none" are choices like any other - they are in the described list. A
// rating lists its scale under rateValues and is checked against it the same way.
//
// A choice a choicesEnableIf turned off is refused as a new selection - a respondent cannot click it -
// and accepted where the question already holds it: the UI keeps a checked item checked when it turns
// off, so resending ["cat", "dog"] with "cat" stored and disabled is the same answer plus "dog".
//
// Two passes per value, and the first that finds something wins. Exact: the comparison the model
// makes when it clears an unknown value (ItemValue.getItemByValue - case kept, nothing trimmed), so
// what passes here is never cleared later, and it is written as sent. Normalized, only when nothing
// matched exactly: case ignored and whitespace trimmed, and the one choice that matches is written as
// the choice's own value - the variant itself would be dropped by the model's next validation, with no
// error to say so. A variant that matches several choices ("a" and "A") names none of them.
function matchChoices(item: IInterviewItem, address: string, value: any, stored: any): IMatchedChoices {
  const choices = item.choices || item.rateValues;
  if (!choices || item.choicesUnknown || Helpers.isValueEmpty(value)) return { value: value };
  const available = choices.filter(choice => choice.disabled !== true).map(choice => choice.value);
  const storedValues: Array<any> = Helpers.isValueEmpty(stored) ? [] : Array.isArray(stored) ? stored : [stored];
  // A disabled choice the question already holds is as selectable as an enabled one.
  const selectable = choices.filter(choice => choice.disabled !== true ||
    storedValues.some(storedValue => isExactChoice(choice.value, storedValue)));
  const values: Array<any> = Array.isArray(value) ? value : [value];
  const res: Array<any> = [];
  // A choice sent twice - exactly, as two variants, or as both - is selected once: a duplicate would
  // count twice against minSelectedChoices and maxSelectedChoices.
  const add = (selected: any): void => {
    if (!res.some(item => isExactChoice(item, selected))) res.push(selected);
  };
  for (let i = 0; i < values.length; i++) {
    const element = values[i];
    if (selectable.some(choice => isExactChoice(choice.value, element))) {
      add(element);
      continue;
    }
    if (choices.some(choice => isExactChoice(choice.value, element))) {
      return { error: notAChoiceError(address, element, available, true) };
    }
    const matches = selectable.filter(choice => isNormalizedChoice(choice.value, element));
    if (matches.length > 1) {
      return { error: notAChoiceError(address, element, available, false, matches.map(choice => choice.value)) };
    }
    if (matches.length === 0) {
      const isDisabled = choices.some(choice => isNormalizedChoice(choice.value, element));
      return { error: notAChoiceError(address, element, available, isDisabled) };
    }
    add(matches[0].value);
  }
  return { value: Array.isArray(value) ? res : res[0] };
}

interface IMatchedChoices {
  value?: any;
  error?: IInterviewError;
}

function isExactChoice(choice: any, value: any): boolean {
  return Helpers.isTwoValueEquals(choice, value, false, true, false);
}

function isNormalizedChoice(choice: any, value: any): boolean {
  return typeof choice === "string" && typeof value === "string" &&
    Helpers.isTwoValueEquals(choice, value, false, false, true);
}

function checkNumber(item: IInterviewItem, address: string, value: any): IInterviewError {
  if (item.valueType !== "number" || typeof value !== "string" || value === "") return undefined;
  return Helpers.isNumber(value) ? undefined : notANumberError(address, value);
}

// What the input itself would not let a respondent type, read off the question as the input reads
// it - never off the described constraints, which also hold the validators' bounds. A validator is
// the model's own check: it reports its own localized error and keeps the value. So are min and
// max: a well-formed date out of bounds is the model's error, as it is in the tester. An input mask's
// min and max are not: the model never checks them, the mask only stops a respondent typing past them.
function checkEnterable(question: Question, address: string, value: any): IInterviewError {
  if (Helpers.isValueEmpty(value)) return undefined;
  return checkDateFormat(question, address, value) || checkMask(question, address, value) ||
    checkMaxLength(question, address, value) || checkChoiceCount(question, address, value);
}

// The shapes a date-like input produces.
const DATE_FORMATS: { [inputType: string]: { regex: RegExp, text: string, isDate?: boolean } } = {
  "date": { regex: /^\d{4}-\d{2}-\d{2}$/, text: "YYYY-MM-DD", isDate: true },
  "datetime-local": { regex: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/, text: "YYYY-MM-DDTHH:mm[:ss]", isDate: true },
  "time": { regex: /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, text: "HH:mm[:ss]" },
  "month": { regex: /^\d{4}-(0[1-9]|1[0-2])$/, text: "YYYY-MM" },
  "week": { regex: /^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$/, text: "YYYY-Www" },
};

function checkDateFormat(question: Question, address: string, value: any): IInterviewError {
  if (!(question instanceof QuestionTextModel)) return undefined;
  const format = DATE_FORMATS[question.inputType];
  if (!format) return undefined;
  // A host that calls the API from code may pass a Date for a date: the model normalizes it to the
  // string the input produces. A JSON consumer cannot send one.
  if (value instanceof Date && format.isDate === true) {
    return isNaN(value.getTime()) ? badFormatError(address, String(value), "a valid date") : undefined;
  }
  const isValid = typeof value === "string" && format.regex.test(value) &&
    (format.isDate !== true || !isNaN(Date.parse(value)));
  return isValid ? undefined : badFormatError(address, value, "a \"" + format.text + "\" string");
}

// One check per mask type, chosen by the type. A mask type without a branch is not checked. Every
// format comes off the question's mask, which has applied survey.locale, survey.regionalFormat and
// the question's maskSettings in that order; survey.regionalFormat is never read here.
function checkMask(question: Question, address: string, value: any): IInterviewError {
  if (!(question instanceof QuestionTextModel) || question.maskTypeIsEmpty) return undefined;
  switch(question.maskType) {
    case "pattern":
      return checkPatternMask(question, address, value);
    case "numeric":
    case "currency":
      return checkNumericMask(question, address, value);
    case "datetime":
      return checkDateTimeMask(question, address, value);
  }
  return undefined;
}

// A number is stored as a number - and with saveMaskedValue as the text the mask makes of it - and a
// text, with saveMaskedValue, as itself. Either is accepted only when it survives the mask unchanged:
// the mask truncates to its precision, drops a minus sign allowNegativeValues forbids, and reads the
// separators of its own locale, so "1.234,5" is another number in en. The model stores whatever it is
// given and checks neither that nor the mask's min and max. A number never goes to getUnmaskedValue:
// it takes the masked text, reads a number's "." as a thousands separator in de-DE, and throws on a
// number for a currency mask.
function checkNumericMask(question: QuestionTextModel, address: string, value: any): IInterviewError {
  const mask: any = question.maskInstance;
  const isSaveMasked = mask.saveMaskedValue === true;
  const example = mask.getMaskedValue(1234.5);
  const shown = (!!example ? JSON.stringify(example) + " " : "") + "(decimal " + JSON.stringify(mask.decimalSeparator) +
    ", thousands " + JSON.stringify(mask.thousandsSeparator) + ")";
  const expected = isSaveMasked ? "a number, or the text the input shows, as " + shown : "a number, shown as " + shown;
  let num: any = undefined;
  if (typeof value === "number") {
    num = isFinite(value) ? value : undefined;
  } else if (isSaveMasked && typeof value === "string") {
    num = mask.getUnmaskedValue(value);
  }
  if (typeof num !== "number" || isNaN(num)) return badFormatError(address, value, expected);
  const range = getNumericRange(mask, num);
  if (!!range) return badFormatError(address, value, range);
  const masked = mask.getMaskedValue(num);
  if (typeof value === "string") {
    return masked === value ? undefined : badFormatError(address, value, expected, masked);
  }
  const roundTrip = typeof masked === "string" ? mask.getUnmaskedValue(masked) : undefined;
  if (roundTrip === value) return undefined;
  return badFormatError(address, value, expected, isSaveMasked ? masked : roundTrip);
}

function getNumericRange(mask: any, num: number): string {
  const min = typeof mask.min === "number" ? mask.min : undefined;
  const max = typeof mask.max === "number" ? mask.max : undefined;
  if ((min === undefined || num >= min) && (max === undefined || num <= max)) return undefined;
  if (min !== undefined && max !== undefined) return "a number from " + min + " to " + max;
  return min !== undefined ? "a number of at least " + min : "a number of at most " + max;
}

// The stored value is an ISO string in the shape the mask reads back (its valueFormat), and with
// saveMaskedValue also the text the input shows. Only an exact round trip is accepted: a display
// text is refused without saveMaskedValue - "05/01/2024" is May in one locale and January in another
// - and so is an ISO value the mask would change: seconds a "HH:MM" input drops, a "yy" year it moves
// to another century. The mask's min and max are compared as ISO text, each cut to the shorter of
// the two, so "2024-12-31T10:30" is within a max of "2024-12-31".
function checkDateTimeMask(question: QuestionTextModel, address: string, value: any): IInterviewError {
  const mask: any = question.maskInstance;
  const pattern = JSON.stringify(mask.activePattern);
  const valueFormat = getMaskValueFormat(mask);
  if (!valueFormat) {
    return badFormatError(address, value, "no value: its " + pattern + " datetime mask stores no date or time");
  }
  const isSaveMasked = mask.saveMaskedValue === true;
  const expected = "a " + JSON.stringify(valueFormat) + " string " +
    (isSaveMasked ? "or the text the input shows, as " + pattern : "(the input shows it as " + pattern + ")");
  if (typeof value !== "string") return badFormatError(address, value, expected);
  let iso: string = undefined;
  if (mask.getUnmaskedValue(mask.getMaskedValue(value)) === value) {
    iso = value;
  } else if (isSaveMasked) {
    const unmasked = mask.getUnmaskedValue(value);
    if (!!unmasked && mask.getMaskedValue(unmasked) === value) iso = unmasked;
  }
  if (!iso) return badFormatError(address, value, expected);
  const isBelow = !!mask.min && compareIsoPrefix(iso, mask.min) < 0;
  const isAbove = !!mask.max && compareIsoPrefix(iso, mask.max) > 0;
  if (!isBelow && !isAbove) return undefined;
  const bounds = !!mask.min && !!mask.max ? "from " + JSON.stringify(mask.min) + " to " + JSON.stringify(mask.max) :
    !!mask.min ? "of " + JSON.stringify(mask.min) + " or later" : "of " + JSON.stringify(mask.max) + " or earlier";
  return badFormatError(address, value, "a " + JSON.stringify(valueFormat) + " value " + bounds);
}

function compareIsoPrefix(iso: string, bound: string): number {
  const length = Math.min(iso.length, bound.length);
  const left = iso.slice(0, length);
  const right = bound.slice(0, length);
  return left < right ? -1 : left > right ? 1 : 0;
}

// The value goes through the mask the way a typed one does, and must come back unchanged and fill
// every position: "abc" never gets into a "999" input, and "12" leaves a placeholder in it. With
// saveMaskedValue the stored value is the masked text, so the round trip starts from the unmasked one.
function checkPatternMask(question: QuestionTextModel, address: string, value: any): IInterviewError {
  const mask: any = question.maskInstance;
  const expected = "text that fills the " + JSON.stringify(mask.pattern) + " pattern mask";
  if (typeof value !== "string" && typeof value !== "number") return badFormatError(address, value, expected);
  const text = String(value);
  const isSaveMasked = mask.saveMaskedValue === true;
  const masked: string = mask.getMaskedValue(isSaveMasked ? mask.getUnmaskedValue(text) : text);
  const roundTrip = isSaveMasked ? masked : mask.getUnmaskedValue(masked);
  if (masked.indexOf(settings.maskSettings.patternPlaceholderChar) > -1 || roundTrip !== text) {
    return badFormatError(address, value, expected);
  }
  return undefined;
}

// getMaxLength() is what the input stops at: the question's maxLength or survey.maxTextLength, and
// null where the input type ignores both.
function checkMaxLength(question: Question, address: string, value: any): IInterviewError {
  if (typeof value !== "string" || !(question instanceof QuestionTextBase)) return undefined;
  const maxLength = question.getMaxLength();
  if (!maxLength || value.length <= maxLength) return undefined;
  return tooLongError(address, maxLength, value.length);
}

// The model disables the remaining check boxes at the limit and never checks the count in code, so
// without this the described maxCount and the stored value disagree. Counted after the
// choices are matched: a choice sent twice is one selection.
function checkChoiceCount(question: Question, address: string, value: any): IInterviewError {
  if (!(question instanceof QuestionCheckboxModel) || !Array.isArray(value)) return undefined;
  const max = question.maxSelectedChoices;
  if (!(max > 0) || value.length <= max) return undefined;
  return tooManyChoicesError(address, max, value.length);
}
