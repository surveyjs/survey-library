import { Base } from "./base";
import { createTimeItems, parseTimeMinutes } from "./time-list";

export interface ITimeSectionItem {
  id: string;
  text: string;
  selected: boolean;
  focused: boolean;
}

export interface ITimeSection {
  id: "hours" | "minutes" | "seconds" | "meridiem";
  items: Array<ITimeSectionItem>;
}

export interface ITimeSectionsUpdate {
  min: string;
  max: string;
  step: number;
  hasSeconds: boolean;
  selectedId: string;
  after?: string;
  is12Hours: boolean;
  amLabel: string;
  pmLabel: string;
}

interface IClock {
  h: number;
  m: number;
  s: number;
  value: string;
}

interface IPendingTime {
  hour24?: number;
  hour12?: number;
  minute?: number;
  second?: number;
  meridiem?: "am" | "pm";
}

// Hours, minutes and, for a 12-hour pattern, AM/PM. Each column lists only values that exist in the slot grid.
export class TimeSectionsModel extends Base {
  private onSelect: (value: string) => void;
  private slots: Array<IClock> = [];
  private pending: IPendingTime = {};
  private committedId: string;
  private is12: boolean;
  private hasSeconds: boolean;
  private amLabel: string;
  private pmLabel: string;
  private focusedSectionId: string;
  private focusedItemId: string;
  private changedSection: string;
  private previousMinutes: number;

  constructor(onSelect: (value: string) => void) {
    super();
    this.onSelect = onSelect;
    this.setPropertyValue("sections", []);
  }
  public get sections(): Array<ITimeSection> {
    return this.getPropertyValue("sections") || [];
  }
  public get rootCss(): string {
    return "sv-time-sections";
  }
  public get columnCss(): string {
    return "sv-time-sections__column";
  }
  public getItemClass(item: ITimeSectionItem): string {
    let css = "sv-time-sections__item";
    if (item.selected) css += " sv-time-sections__item--selected";
    if (item.focused) css += " sv-time-sections__item--focused";
    return css;
  }
  public update(options: ITimeSectionsUpdate): void {
    this.is12 = !!options.is12Hours;
    this.hasSeconds = !!options.hasSeconds;
    this.amLabel = options.amLabel || "AM";
    this.pmLabel = options.pmLabel || "PM";
    this.slots = readSlots(options);
    const selected = options.selectedId || "";
    if (selected !== this.committedId) {
      this.committedId = selected;
      this.pending = readPending(selected);
    }
    this.rebuild();
  }
  public select(sectionId: string, itemId: string): string | undefined {
    this.previousMinutes = this.pendingMinutes();
    this.changedSection = sectionId;
    this.applyPart(sectionId, itemId);
    this.focusedSectionId = sectionId;
    this.focusedItemId = itemId;
    const value = this.resolve();
    if (!!value) {
      const committed = this.committedId;
      this.onSelect(value);
      if (this.committedId === committed)this.rebuild();
      return value;
    }
    this.rebuild();
    return undefined;
  }
  public selectFocused(): string | undefined {
    if (!this.focusedSectionId || this.focusedItemId === undefined) return undefined;
    return this.select(this.focusedSectionId, this.focusedItemId);
  }
  public move(sectionDelta: number, itemDelta: number): void {
    const sections = this.sections;
    if (sections.length === 0) return;
    let sectionIndex = sections.findIndex(section => section.id === this.focusedSectionId);
    if (sectionIndex < 0) sectionIndex = 0;
    if (!this.focusedItemId && itemDelta !== 0 && sectionDelta === 0) {
      const section = sections[sectionIndex];
      const item = section.items.filter(it => it.selected)[0] || section.items[0];
      this.focusedSectionId = section.id;
      this.focusedItemId = !!item ? item.id : undefined;
      this.rebuild();
      return;
    }
    if (sectionDelta !== 0) {
      sectionIndex = (sectionIndex + sectionDelta + sections.length) % sections.length;
      const section = sections[sectionIndex];
      const item = section.items.filter(it => it.id === this.focusedItemId)[0]
        || section.items.filter(it => it.selected)[0]
        || section.items[0];
      this.focusedSectionId = section.id;
      this.focusedItemId = !!item ? item.id : undefined;
      this.rebuild();
      return;
    }
    const section = sections[sectionIndex];
    const items = section.items;
    if (items.length === 0) return;
    let index = items.findIndex(it => it.id === this.focusedItemId);
    if (index < 0) index = 0;
    else index = (index + itemDelta + items.length) % items.length;
    this.focusedSectionId = section.id;
    this.focusedItemId = items[index].id;
    this.rebuild();
  }
  private resolve(): string | undefined {
    this.adoptSingleMeridiem();
    if (!this.isComplete()) return undefined;
    const matched = this.slots.filter(slot => this.matchesAll(slot));
    if (matched.length === 1) return matched[0].value;
    const chosen = this.closestSlot();
    if (!chosen) return undefined;
    this.pending = readPending(chosen.value);
    return chosen.value;
  }
  private closestSlot(): IClock | undefined {
    let candidates = this.slots.filter(slot => this.partEquals(slot, this.changedSection));
    ["hours", "minutes", "seconds", "meridiem"].forEach(sectionId => {
      if (sectionId === this.changedSection) return;
      const narrower = candidates.filter(slot => this.partEquals(slot, sectionId));
      if (narrower.length > 0) candidates = narrower;
    });
    if (candidates.length === 0) return undefined;
    if (this.previousMinutes === undefined) return candidates[0];
    let best = candidates[0];
    let bestDistance = Math.abs(slotMinutes(best) - this.previousMinutes);
    candidates.forEach(slot => {
      const distance = Math.abs(slotMinutes(slot) - this.previousMinutes);
      if (distance < bestDistance) {
        best = slot;
        bestDistance = distance;
      }
    });
    return best;
  }
  private matchesAll(slot: IClock): boolean {
    return this.partEquals(slot, "hours") && this.partEquals(slot, "minutes") && this.partEquals(slot, "seconds") && this.partEquals(slot, "meridiem");
  }
  private isComplete(): boolean {
    if (this.pending.minute === undefined) return false;
    if (this.hasSeconds && this.pending.second === undefined) return false;
    return this.pendingHour24() !== undefined;
  }
  private adoptSingleMeridiem(): void {
    if (!this.is12 || !!this.pending.meridiem) return;
    const found: Array<"am" | "pm"> = [];
    this.columnSlots("meridiem").forEach(slot => {
      const marker = slot.h >= 12 ? "pm" : "am";
      if (found.indexOf(marker) < 0) found.push(marker);
    });
    if (found.length === 1)this.pending.meridiem = found[0];
  }
  private rebuild(): void {
    this.adoptSingleMeridiem();
    const sections: Array<ITimeSection> = [];
    const hours = this.hourItems();
    if (hours.length > 0) sections.push({ id: "hours", items: this.decorate("hours", hours) });
    const minutes = this.numberItems("minutes");
    if (minutes.length > 0) sections.push({ id: "minutes", items: this.decorate("minutes", minutes) });
    if (this.hasSeconds) {
      const seconds = this.numberItems("seconds");
      if (seconds.length > 0) sections.push({ id: "seconds", items: this.decorate("seconds", seconds) });
    }
    if (this.is12) {
      const meridiem = this.meridiemItems();
      if (meridiem.length > 0) sections.push({ id: "meridiem", items: this.decorate("meridiem", meridiem) });
    }
    this.keepFocus(sections);
    this.setPropertyValue("sections", sections.map(section => ({
      id: section.id,
      items: section.items.map(item => ({
        id: item.id,
        text: item.text,
        selected: item.selected,
        focused: section.id === this.focusedSectionId && item.id === this.focusedItemId
      }))
    })));
  }
  private decorate(sectionId: string, items: Array<{ id: string, text: string }>): Array<ITimeSectionItem> {
    const selectedId = this.selectedItemId(sectionId);
    return items.map(item => ({ id: item.id, text: item.text, selected: item.id === selectedId, focused: false }));
  }
  private keepFocus(sections: Array<ITimeSection>): void {
    if (!this.focusedSectionId) return;
    const section = sections.filter(item => item.id === this.focusedSectionId)[0];
    if (!section || section.items.length === 0) {
      this.focusedSectionId = undefined;
      this.focusedItemId = undefined;
      return;
    }
    if (!this.focusedItemId || !section.items.some(item => item.id === this.focusedItemId)) {
      const selected = section.items.filter(item => item.selected)[0] || section.items[0];
      this.focusedItemId = selected.id;
    }
  }
  private hourItems(): Array<{ id: string, text: string }> {
    const values: Array<number> = [];
    this.columnSlots("hours").forEach(slot => {
      const hour = this.is12 ? (slot.h % 12 || 12) : slot.h;
      if (values.indexOf(hour) < 0) values.push(hour);
    });
    values.sort((left, right) => (this.is12 ? (left === 12 ? 0 : left) : left) - (this.is12 ? (right === 12 ? 0 : right) : right));
    return values.map(hour => ({ id: String(hour), text: String(hour).padStart(2, "0") }));
  }
  private numberItems(sectionId: "minutes" | "seconds"): Array<{ id: string, text: string }> {
    const values: Array<number> = [];
    this.columnSlots(sectionId).forEach(slot => {
      const value = sectionId === "minutes" ? slot.m : slot.s;
      if (values.indexOf(value) < 0) values.push(value);
    });
    values.sort((left, right) => left - right);
    return values.map(value => ({ id: String(value), text: String(value).padStart(2, "0") }));
  }
  private meridiemItems(): Array<{ id: string, text: string }> {
    const items: Array<{ id: string, text: string }> = [];
    let am = false;
    let pm = false;
    this.columnSlots("meridiem").forEach(slot => {
      if (slot.h >= 12) pm = true;
      else am = true;
    });
    if (am) items.push({ id: "am", text: this.amLabel });
    if (pm) items.push({ id: "pm", text: this.pmLabel });
    return items;
  }
  private columnSlots(sectionId: string): Array<IClock> {
    return this.slots.filter(slot => {
      if (sectionId !== "hours" && !this.partEquals(slot, "hours")) return false;
      if (sectionId === "seconds" && !this.partEquals(slot, "minutes")) return false;
      if (sectionId !== "meridiem" && !this.partEquals(slot, "meridiem")) return false;
      return true;
    });
  }
  private selectedItemId(sectionId: string): string | undefined {
    if (sectionId === "hours") {
      const hour = this.is12 ? this.pending.hour12 : this.pending.hour24;
      return hour === undefined ? undefined : String(hour);
    }
    if (sectionId === "minutes") return this.pending.minute === undefined ? undefined : String(this.pending.minute);
    if (sectionId === "seconds") return this.pending.second === undefined ? undefined : String(this.pending.second);
    return this.pending.meridiem;
  }
  private applyPart(sectionId: string, itemId: string): void {
    const value = Number(itemId);
    if (sectionId === "hours") {
      if (this.is12)this.pending.hour12 = value;
      else this.pending.hour24 = value;
      return;
    }
    if (sectionId === "minutes") {
      this.pending.minute = value;
      return;
    }
    if (sectionId === "seconds") {
      this.pending.second = value;
      return;
    }
    if (sectionId === "meridiem")this.pending.meridiem = itemId === "pm" ? "pm" : "am";
  }
  private partEquals(slot: IClock, sectionId: string): boolean {
    if (sectionId === "hours") {
      if (this.is12) return this.pending.hour12 === undefined || (slot.h % 12 || 12) === this.pending.hour12;
      return this.pending.hour24 === undefined || slot.h === this.pending.hour24;
    }
    if (sectionId === "minutes") return this.pending.minute === undefined || slot.m === this.pending.minute;
    if (sectionId === "seconds") return !this.hasSeconds || this.pending.second === undefined || slot.s === this.pending.second;
    if (!this.is12 || !this.pending.meridiem) return true;
    return (slot.h >= 12 ? "pm" : "am") === this.pending.meridiem;
  }
  private pendingHour24(): number | undefined {
    if (!this.is12) return this.pending.hour24;
    if (this.pending.hour12 === undefined || !this.pending.meridiem) return undefined;
    const hour = this.pending.hour12 % 12;
    return this.pending.meridiem === "pm" ? hour + 12 : hour;
  }
  private pendingMinutes(): number | undefined {
    const hour = this.pendingHour24();
    if (hour === undefined || this.pending.minute === undefined) return undefined;
    return hour * 60 + this.pending.minute;
  }
}

function readSlots(options: ITimeSectionsUpdate): Array<IClock> {
  const after = parseTimeMinutes(options.after);
  const slots: Array<IClock> = [];
  createTimeItems(options.min, options.max, options.step, options.hasSeconds, value => value).forEach(item => {
    const clock = parseClock(item.value);
    if (!clock) return;
    if (after !== undefined && slotMinutes(clock) <= after) return;
    slots.push(clock);
  });
  return slots;
}

function readPending(value: string): IPendingTime {
  const clock = parseClock(value);
  if (!clock) return {};
  return {
    hour24: clock.h,
    hour12: clock.h % 12 || 12,
    minute: clock.m,
    second: clock.s,
    meridiem: clock.h >= 12 ? "pm" : "am"
  };
}

function parseClock(value: string): IClock | undefined {
  const match = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value || "");
  if (!match) return undefined;
  return { h: Number(match[1]), m: Number(match[2]), s: match[3] !== undefined ? Number(match[3]) : 0, value: match[3] !== undefined ? value : match[1] + ":" + match[2] };
}

function slotMinutes(slot: IClock): number {
  return slot.h * 60 + slot.m;
}
