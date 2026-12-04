import { Base } from "./base";
import { Action } from "./actions/action";
import { ListModel } from "./list";

export interface ITimeListItem {
  value: string;
  text: string;
}

export interface ITimeListUpdate {
  min: string;
  max: string;
  step: number;
  hasSeconds: boolean;
  format: (value: string) => string;
  selectedId: string;
  filter: string;
  scroll: boolean;
  forceScroll: boolean;
  after?: string;
}

export class TimeListModel extends Base {
  private listValue: ListModel;
  private itemsStamp: string;
  private onSelect: (value: string) => void;

  constructor(onSelect: (value: string) => void) {
    super();
    this.onSelect = onSelect;
    this.listValue = new ListModel([], (item) => this.onSelect(item.id), true);
    this.listValue.setSearchEnabled(false);
    this.listValue.setOnTextSearchCallback((item, text) => timeItemMatches(item.title || "", text));
  }
  public get list(): ListModel {
    return this.listValue;
  }
  public setCssClasses(classes: any): void {
    if (!!classes)this.listValue.cssClasses = classes;
  }
  public update(options: ITimeListUpdate): void {
    let items = createTimeItems(options.min, options.max, options.step, options.hasSeconds, options.format);
    const after = parseTimeMinutes(options.after);
    if (after !== undefined) {
      items = items.filter(item => {
        const minutes = parseTimeMinutes(item.value);
        return minutes !== undefined && minutes > after;
      });
    }
    const itemsStamp = items.map(item => item.value + "\n" + item.text).join("\n");
    if (itemsStamp !== this.itemsStamp) {
      this.itemsStamp = itemsStamp;
      this.listValue.setItems(items.map(item => new Action({ id: item.value, title: item.text, disableTabStop: true })), false);
    }
    const selectedId = this.listValue.selectedItem?.id;
    const selected = this.listValue.actions.filter(action => action.id === options.selectedId)[0];
    this.listValue.selectedItem = selected;
    const filter = options.filter || "";
    const filterChanged = this.listValue.filterString !== filter;
    if (filterChanged)this.listValue.filterString = filter;
    if (filterChanged && !!filter) {
      const visible = this.listValue.visibleItems;
      const selected = visible.filter(item => item.id === options.selectedId)[0];
      this.listValue.focusedItem = selected || visible[0];
    }
    if (!!options.scroll && !!selected && this.listValue.isItemVisible(selected) && (!!options.forceScroll || selected.id !== selectedId)) {
      this.listValue.scrollToSelectedItem();
    }
  }
  public scrollToSelected(): void {
    const selectedId = this.listValue.selectedItem?.id;
    const selected = this.listValue.actions.filter(action => action.id === selectedId)[0];
    if (!!selected && this.listValue.isItemVisible(selected)) {
      this.listValue.scrollToSelectedItem();
    }
  }
  public dispose(): void {
    this.listValue.dispose();
    super.dispose();
  }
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
function timeItemMatches(title: string, filter: string): boolean {
  if (!filter) return true;
  const digits = timeDigits(filter);
  const marker = timeMarker(filter);
  if (!!digits && timeDigits(title).indexOf(digits) !== 0) return false;
  if (!!marker && timeMarker(title) !== marker) return false;
  return true;
}
