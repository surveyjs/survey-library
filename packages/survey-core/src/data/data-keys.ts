import { getNameOfSuffixedKey, Helpers } from "../helpers";
import { settings } from "../settings";

// A key of a container's value is known when a question stores its value under it, or under the name in
// front of the comment or the totals suffix. Case-sensitive.
export function isDataKeyKnown(key: string, isValueNameKnown: (valueName: string) => boolean): boolean {
  if (isValueNameKnown(key)) return true;
  const name = getNameOfSuffixedKey(key, settings.commentSuffix) ?? getNameOfSuffixedKey(key, settings.matrix.totalsSuffix);
  return !!name && isValueNameKnown(name);
}
// The keys of a value that the rule doesn't know; none when the value is not an object.
export function getUnknownDataKeys(value: any, isValueNameKnown: (valueName: string) => boolean): Array<string> {
  if (!Helpers.isValueObject(value, true)) return [];
  return Object.keys(value).filter((key: string): boolean => !isDataKeyKnown(key, isValueNameKnown));
}
