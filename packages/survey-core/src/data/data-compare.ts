import { Helpers } from "../helpers";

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
