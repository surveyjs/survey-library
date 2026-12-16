import { Helpers } from "../helpers";
import type { ISurvey } from "../interfaces/survey-interfaces";

// The compare before a write into any container: "", undefined and null are one empty value;
// otherwise case-sensitive, no trim, numbers not converted.
export function isDataValueEqual(x: any, y: any): boolean {
  if (x === "" || x === undefined) x = null;
  if (y === "" || y === undefined) y = null;
  if (x === null || y === null) return x === y;
  return Helpers.checkIfValuesEqual(x, y, { ignoreOrder: false, caseSensitive: true, trimStrings: false, doNotConvertNumbers: true });
}
// The compare before a change notification (onValueChanged and a record's Changed): numbers converted, so a type-only
// write ("5" over 5) is stored without one.
export function isDataChangeSilent(value: any, oldValue: any): boolean {
  return Helpers.checkIfValuesEqual(value, oldValue, { ignoreOrder: false, caseSensitive: true, trimStrings: false });
}
// An empty value ("", null, [], {}) removes its key, unless keepEmptyValues is on and no system clear runs
// (ISurvey.runDeletingEmptyValues). undefined always removes it.
export function isEmptyDataValueRemoved(val: any, survey: ISurvey): boolean {
  if (!Helpers.isValueEmpty(val)) return false;
  return val === undefined || !survey?.runtimeSettings.keepEmptyValues || survey.isDeletingEmptyValues;
}
// A kept empty value equals undefined and null (isDataValueEqual), yet an empty value that removes the key changes it.
export function isKeptEmptyValueRemoved(oldValue: any, newValue: any, survey: ISurvey): boolean {
  return oldValue !== undefined && !!survey?.runtimeSettings.keepEmptyValues && isEmptyDataValueRemoved(newValue, survey);
}
