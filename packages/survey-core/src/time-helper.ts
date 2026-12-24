export interface ITimeListItem {
  value: string;
  text: string;
}

export function parseTimeMinutes(val: any): number | undefined {
  if (typeof val !== "string") return undefined;
  const match = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(val);
  if (!match) return undefined;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = match[3] !== undefined ? Number(match[3]) : 0;
  if (hours > 23 || minutes > 59 || seconds > 59) return undefined;
  return hours * 60 + minutes;
}

export function createTimeItems(min: string, max: string, step: number, hasSeconds: boolean, format: (value: string) => string): Array<ITimeListItem> {
  const parsedMin = parseTimeMinutes(min);
  const parsedMax = parseTimeMinutes(max);
  const start = parsedMin !== undefined ? parsedMin : 0;
  const end = parsedMax !== undefined ? parsedMax : 23 * 60 + 59;
  const slot = step >= 1 ? step : 15;
  const items: Array<ITimeListItem> = [];
  if (start > end) return items;
  for (let minute = start; minute <= end && minute < 24 * 60; minute += slot) {
    const value = formatTimeValue(minute, hasSeconds);
    items.push({ value: value, text: format(value) });
  }
  return items;
}

export function filterTimeItems(items: Array<ITimeListItem>, filter: string): Array<ITimeListItem> {
  if (!filter) return items;
  return items.filter(item => timeItemMatches(item.text, filter));
}

export function filterTimeItemsAfter(items: Array<ITimeListItem>, after: string): Array<ITimeListItem> {
  const bound = parseTimeMinutes(after);
  if (bound === undefined) return items;
  return items.filter(item => {
    const minutes = parseTimeMinutes(item.value);
    return minutes !== undefined && minutes > bound;
  });
}

export function timeItemMatches(title: string, filter: string): boolean {
  if (!filter) return true;
  const digits = timeDigits(filter);
  const marker = timeMarker(filter);
  // The hour may be written with a leading zero on either side: "7" finds "07:00", "07" finds "7:00"
  if (!!digits) {
    const titleDigits = timeDigits(title);
    if (titleDigits.indexOf(digits) !== 0 && titleDigits.replace(/^0/, "").indexOf(digits.replace(/^0/, "")) !== 0) return false;
  }
  if (!!marker && timeMarker(title) !== marker) return false;
  return true;
}

function formatTimeValue(totalMinutes: number, withSeconds: boolean): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const text = String(hours).padStart(2, "0") + ":" + String(minutes).padStart(2, "0");
  return withSeconds ? text + ":00" : text;
}
function timeDigits(text: string): string {
  return (text || "").replace(/\D/g, "");
}
function timeMarker(text: string): string {
  const match = /[ap]/i.exec(text || "");
  return !!match ? match[0].toLowerCase() : "";
}
