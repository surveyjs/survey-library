// The dataNesting modes that nest a container without a valueName under its name, and the container
// kinds each applies to ("Nest Every Panel or Page" in docs/design-survey-nested-data.md).
const byNameModes: { [mode: string]: Array<string> } = {
  panel: ["panel"],
  page: ["page"],
  panelAndPage: ["panel", "page"]
};
// kind: "panel" or "page" on the survey's data; "record" inside a record or a records template, which no by-name
// mode lists, so it nests under valueName only; "" for a container that never nests.
export function getDataNestingKey(dataNesting: string, kind: string, valueName: string, name: string): string {
  if (dataNesting === "none" || !kind) return "";
  const key = getValueNameKey(valueName);
  if (!!key) return key;
  const kinds = byNameModes[dataNesting];
  return !!kinds && kinds.indexOf(kind) > -1 ? name || "" : "";
}
// A container's valueName as a key. One loaded from JSON is not checked as a set one is (onSettingValue does not
// run while loading), so a number is read as its text and the value is trimmed: a blank valueName is no key.
export function getValueNameKey(valueName: any): string {
  return valueName === undefined || valueName === null ? "" : String(valueName).trim();
}
