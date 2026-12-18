import { Base } from "./base";
import { Action } from "./actions/action";
import { ListModel } from "./list";
import { defaultSelectListCss } from "./selectlistCss";
import { createTimeItems, parseTimeMinutes } from "./time-helper";

export type TimeSectionId = "hours" | "minutes" | "seconds" | "meridiem";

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

interface IColumnScroll {
  column: HTMLElement;
  scroller: HTMLElement;
  reveal: () => void;
  keep: () => void;
  timer?: ReturnType<typeof setTimeout>;
}

const sectionIds: Array<TimeSectionId> = ["hours", "minutes", "seconds", "meridiem"];

// Hours, minutes and, for a 12-hour pattern, AM/PM. Each column is a ListModel of values that exist in the slot grid.
export class TimeSectionsModel extends Base {
  private onSelect: (value: string) => void;
  private slots: Array<IClock> = [];
  private pending: IPendingTime = {};
  private committedId: string;
  private is12: boolean;
  private hasSeconds: boolean;
  private amLabel: string;
  private pmLabel: string;
  private focusedSectionId: TimeSectionId;
  private focusedItemId: string;
  // The blue ring is the keyboard highlight. A click still remembers the item for the next arrow.
  private keyboardFocus = false;
  private changedSection: string;
  private previousMinutes: number;
  private hoursValue: ListModel;
  private minutesValue: ListModel;
  private secondsValue: ListModel;
  private meridiemValue: ListModel;
  private itemsStamp: { [id: string]: string } = {};
  private listCss: any;
  // The gutter stays reserved. This class only paints the thumb while the user wheels or drags the column.
  private columnScroll = new Map<ListModel, IColumnScroll>();

  constructor(onSelect: (value: string) => void) {
    super();
    this.onSelect = onSelect;
    this.hoursValue = this.createList("hours");
    this.minutesValue = this.createList("minutes");
    this.setPropertyValue("sections", []);
  }
  public get hours(): ListModel {
    return this.hoursValue;
  }
  public get minutes(): ListModel {
    return this.minutesValue;
  }
  public get seconds(): ListModel {
    return this.secondsValue;
  }
  public get meridiem(): ListModel {
    return this.meridiemValue;
  }
  public get sections(): Array<ListModel> {
    return this.getPropertyValue("sections") || [];
  }
  public get focusedList(): ListModel {
    return this.listFor(this.focusedSectionId) || this.sections[0];
  }
  public get rootCss(): string {
    return "sv-time-sections";
  }
  public get columnCss(): string {
    return "sv-time-sections__column";
  }
  public setCssClasses(classes: any): void {
    const css = { ...defaultSelectListCss, ...(classes || {}) };
    css.root = defaultSelectListCss.root + " " + this.columnCss;
    this.listCss = css;
    sectionIds.forEach(id => {
      const list = this.listFor(id);
      if (!!list) list.cssClasses = css;
    });
  }
  public update(options: ITimeSectionsUpdate): void {
    this.is12 = !!options.is12Hours;
    this.hasSeconds = !!options.hasSeconds;
    this.amLabel = options.amLabel || "AM";
    this.pmLabel = options.pmLabel || "PM";
    this.slots = this.readSlots(options);
    const selected = options.selectedId || "";
    if (selected !== this.committedId) {
      this.committedId = selected;
      this.pending = this.readPending(selected);
    }
    this.rebuild();
  }
  public selectFocused(): string | undefined {
    this.keyboardFocus = true;
    const item = this.focusedList?.focusedItem || this.focusedList?.selectedItem;
    if (!item || !this.focusedList) return undefined;
    return this.select(this.focusedList.listAriaLabel, item.id);
  }
  public select(sectionId: string, itemId: string): string | undefined {
    this.previousMinutes = this.pendingMinutes();
    this.changedSection = sectionId;
    this.applyPart(sectionId, itemId);
    this.focusedSectionId = sectionId as TimeSectionId;
    this.focusedItemId = itemId;
    // An empty time is incomplete until every column has a value. The first click fills the rest.
    if (!this.committedId)this.fillEmptySections();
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
  public move(sectionDelta: number, itemDelta: number): void {
    this.keyboardFocus = true;
    const sections = this.sections;
    if (sections.length === 0) return;
    let index = sections.indexOf(this.focusedList);
    if (index < 0) index = 0;
    if (!this.focusedList?.focusedItem && itemDelta !== 0 && sectionDelta === 0) {
      const list = sections[index];
      const item = this.visibleItem(list, list.selectedItem?.id) || list.visibleItems[0];
      this.focusedSectionId = list.listAriaLabel as TimeSectionId;
      this.focusedItemId = item?.id;
      this.rebuild();
      return;
    }
    if (sectionDelta !== 0) {
      index = (index + sectionDelta + sections.length) % sections.length;
      const list = sections[index];
      const item = this.visibleItem(list, this.focusedItemId)
        || this.visibleItem(list, list.selectedItem?.id)
        || list.visibleItems[0];
      this.focusedSectionId = list.listAriaLabel as TimeSectionId;
      this.focusedItemId = item?.id;
      this.rebuild();
      return;
    }
    const list = sections[index];
    if (itemDelta > 0) list.focusNextVisibleItem();
    else list.focusPrevVisibleItem();
    this.focusedSectionId = list.listAriaLabel as TimeSectionId;
    this.focusedItemId = list.focusedItem?.id;
    list.scrollToFocusedItem();
  }
  public scrollToSelected(): void {
    // A click keeps a focused item but does not paint the focus class, so the focused scroll finds nothing.
    const focused = this.focusedList;
    if (this.keyboardFocus && !!focused?.focusedItem) {
      focused.scrollToFocusedItem();
    }
    this.sections.forEach(list => {
      if (!list.selectedItem) return;
      if (this.keyboardFocus && list === focused && !!focused?.focusedItem) return;
      list.scrollToSelectedItem();
    });
  }
  public dispose(): void {
    sectionIds.forEach(id => {
      const list = this.listFor(id);
      if (!list) return;
      this.releaseColumnScroll(list);
      list.dispose();
    });
    super.dispose();
  }
  private createList(sectionId: TimeSectionId): ListModel {
    const list = new ListModel([], (item) => {
      this.keyboardFocus = false;
      this.select(sectionId, item.id);
    }, true);
    this.watchColumnScroll(list);
    const isItemFocused = list.isItemFocused.bind(list);
    list.isItemFocused = (item) => this.keyboardFocus && isItemFocused(item);
    list.setSearchEnabled(false);
    list.listAriaLabel = sectionId;
    if (!!this.listCss) list.cssClasses = this.listCss;
    return list;
  }
  private watchColumnScroll(list: ListModel): void {
    const init = list.initListContainerHtmlElement.bind(list);
    list.initListContainerHtmlElement = (element: HTMLElement) => {
      this.releaseColumnScroll(list);
      init(element);
      if (!element) return;
      const column = (element.closest("." + this.columnCss) as HTMLElement) || element;
      const scroller = (column.querySelector("." + list.cssClasses.itemsContainer) as HTMLElement) || column;
      const reveal = () => this.revealColumnScroll(list);
      // scrollIntoView moves the list too. The thumb stays hidden until a wheel or a touch.
      const keep = () => {
        if (!scroller.classList.contains("sv-time-sections--scrolling")) return;
        this.revealColumnScroll(list);
      };
      column.addEventListener("wheel", reveal, { passive: true });
      column.addEventListener("touchmove", reveal, { passive: true });
      scroller.addEventListener("scroll", keep);
      this.columnScroll.set(list, { column: column, scroller: scroller, reveal: reveal, keep: keep });
    };
  }
  private revealColumnScroll(list: ListModel): void {
    const state = this.columnScroll.get(list);
    if (!state) return;
    state.scroller.classList.add("sv-time-sections--scrolling");
    if (state.timer) clearTimeout(state.timer);
    state.timer = setTimeout(() => {
      state.scroller.classList.remove("sv-time-sections--scrolling");
      state.timer = undefined;
    }, 800);
  }
  private releaseColumnScroll(list: ListModel): void {
    const state = this.columnScroll.get(list);
    if (!state) return;
    state.column.removeEventListener("wheel", state.reveal);
    state.column.removeEventListener("touchmove", state.reveal);
    state.scroller.removeEventListener("scroll", state.keep);
    if (state.timer) clearTimeout(state.timer);
    state.scroller.classList.remove("sv-time-sections--scrolling");
    this.columnScroll.delete(list);
  }
  private listFor(sectionId: TimeSectionId): ListModel {
    if (sectionId === "hours") return this.hoursValue;
    if (sectionId === "minutes") return this.minutesValue;
    if (sectionId === "seconds") return this.secondsValue;
    if (sectionId === "meridiem") return this.meridiemValue;
    return undefined;
  }
  private ensureList(sectionId: TimeSectionId): ListModel {
    let list = this.listFor(sectionId);
    if (!!list) return list;
    list = this.createList(sectionId);
    if (sectionId === "seconds")this.secondsValue = list;
    if (sectionId === "meridiem")this.meridiemValue = list;
    return list;
  }
  private rebuild(): void {
    this.adoptSingleMeridiem();
    this.syncList("hours", this.hourItemsFrom(this.slots), this.hourItemsFrom(this.columnSlots("hours")));
    this.syncList("minutes", this.numberItemsFrom("minutes", this.slots), this.numberItemsFrom("minutes", this.columnSlots("minutes")));
    this.syncList("seconds", this.hasSeconds ? this.numberItemsFrom("seconds", this.slots) : [], this.hasSeconds ? this.numberItemsFrom("seconds", this.columnSlots("seconds")) : []);
    this.syncList("meridiem", this.is12 ? this.meridiemItemsFrom(this.slots) : [], this.is12 ? this.meridiemItemsFrom(this.columnSlots("meridiem")) : []);
    this.keepFocus();
    this.setPropertyValue("sections", this.visibleLists());
    this.scrollToSelected();
  }
  private visibleLists(): Array<ListModel> {
    return sectionIds.map(id => this.listFor(id)).filter(list => !!list && list.visibleItems.length > 0);
  }
  private syncList(sectionId: TimeSectionId, allItems: Array<{ id: string, text: string }>, visibleItems: Array<{ id: string, text: string }>): void {
    if (allItems.length === 0) {
      const list = this.listFor(sectionId);
      if (!!list && list.actions.length > 0) list.setItems([], false);
      this.itemsStamp[sectionId] = "";
      return;
    }
    const list = this.ensureList(sectionId);
    const stamp = allItems.map(item => item.id + "\n" + item.text).join("\n");
    if (stamp !== this.itemsStamp[sectionId]) {
      this.itemsStamp[sectionId] = stamp;
      list.setItems(allItems.map(item => new Action({ id: item.id, title: item.text, disableTabStop: true })), false);
    }
    const allowed: { [id: string]: boolean } = {};
    visibleItems.forEach(item => { allowed[item.id] = true; });
    list.actions.forEach(action => {
      action.visible = !!allowed[action.id];
    });
    const selectedId = this.selectedItemId(sectionId);
    list.selectedItem = this.visibleItem(list, selectedId);
    if (this.focusedSectionId === sectionId) {
      list.focusedItem = this.visibleItem(list, this.focusedItemId) || list.selectedItem as Action;
    } else {
      list.resetFocusedItem();
    }
  }
  private keepFocus(): void {
    const lists = this.visibleLists();
    if (lists.length === 0) {
      this.focusedSectionId = undefined;
      this.focusedItemId = undefined;
      return;
    }
    let list = this.listFor(this.focusedSectionId);
    if (!list || lists.indexOf(list) < 0) list = lists[0];
    this.focusedSectionId = list.listAriaLabel as TimeSectionId;
    if (!this.focusedItemId || !this.visibleItem(list, this.focusedItemId)) {
      this.focusedItemId = (this.visibleItem(list, list.selectedItem?.id) || list.visibleItems[0])?.id;
    }
  }
  private fillEmptySections(): void {
    this.adoptSingleMeridiem();
    sectionIds.forEach(sectionId => {
      if (this.selectedItemId(sectionId) !== undefined) return;
      const items = this.availableItems(sectionId);
      if (items.length === 0) return;
      this.applyPart(sectionId, items[0].id);
    });
  }
  private availableItems(sectionId: TimeSectionId): Array<{ id: string, text: string }> {
    if (sectionId === "hours") return this.hourItemsFrom(this.columnSlots("hours"));
    if (sectionId === "minutes") return this.numberItemsFrom("minutes", this.columnSlots("minutes"));
    if (sectionId === "seconds") return this.hasSeconds ? this.numberItemsFrom("seconds", this.columnSlots("seconds")) : [];
    if (sectionId === "meridiem") return this.is12 ? this.meridiemItemsFrom(this.columnSlots("meridiem")) : [];
    return [];
  }
  private resolve(): string | undefined {
    this.adoptSingleMeridiem();
    if (!this.isComplete()) return undefined;
    const matched = this.slots.filter(slot => this.matchesAll(slot));
    if (matched.length === 1) return matched[0].value;
    const chosen = this.closestSlot();
    if (!chosen) return undefined;
    this.pending = this.readPending(chosen.value);
    return chosen.value;
  }
  private closestSlot(): IClock | undefined {
    let candidates = this.slots.filter(slot => this.partEquals(slot, this.changedSection));
    sectionIds.forEach(sectionId => {
      if (sectionId === this.changedSection) return;
      const narrower = candidates.filter(slot => this.partEquals(slot, sectionId));
      if (narrower.length > 0) candidates = narrower;
    });
    if (candidates.length === 0) return undefined;
    if (this.previousMinutes === undefined) return candidates[0];
    let best = candidates[0];
    let bestDistance = Math.abs(this.slotMinutes(best) - this.previousMinutes);
    candidates.forEach(slot => {
      const distance = Math.abs(this.slotMinutes(slot) - this.previousMinutes);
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
  private hourItemsFrom(slots: Array<IClock>): Array<{ id: string, text: string }> {
    const values: Array<number> = [];
    slots.forEach(slot => {
      const hour = this.is12 ? (slot.h % 12 || 12) : slot.h;
      if (values.indexOf(hour) < 0) values.push(hour);
    });
    values.sort((left, right) => (this.is12 ? (left === 12 ? 0 : left) : left) - (this.is12 ? (right === 12 ? 0 : right) : right));
    return values.map(hour => ({ id: String(hour), text: String(hour).padStart(2, "0") }));
  }
  private numberItemsFrom(sectionId: "minutes" | "seconds", slots: Array<IClock>): Array<{ id: string, text: string }> {
    const values: Array<number> = [];
    slots.forEach(slot => {
      const value = sectionId === "minutes" ? slot.m : slot.s;
      if (values.indexOf(value) < 0) values.push(value);
    });
    values.sort((left, right) => left - right);
    return values.map(value => ({ id: String(value), text: String(value).padStart(2, "0") }));
  }
  private meridiemItemsFrom(slots: Array<IClock>): Array<{ id: string, text: string }> {
    const items: Array<{ id: string, text: string }> = [];
    let am = false;
    let pm = false;
    slots.forEach(slot => {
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
  private readSlots(options: ITimeSectionsUpdate): Array<IClock> {
    const after = parseTimeMinutes(options.after);
    const slots: Array<IClock> = [];
    createTimeItems(options.min, options.max, options.step, options.hasSeconds, value => value).forEach(item => {
      const clock = this.parseClock(item.value);
      if (!clock) return;
      if (after !== undefined && this.slotMinutes(clock) <= after) return;
      slots.push(clock);
    });
    return slots;
  }
  private readPending(value: string): IPendingTime {
    const clock = this.parseClock(value);
    if (!clock) return {};
    return {
      hour24: clock.h,
      hour12: clock.h % 12 || 12,
      minute: clock.m,
      second: clock.s,
      meridiem: clock.h >= 12 ? "pm" : "am"
    };
  }
  private parseClock(value: string): IClock | undefined {
    const match = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value || "");
    if (!match) return undefined;
    return { h: Number(match[1]), m: Number(match[2]), s: match[3] !== undefined ? Number(match[3]) : 0, value: match[3] !== undefined ? value : match[1] + ":" + match[2] };
  }
  private slotMinutes(slot: IClock): number {
    return slot.h * 60 + slot.m;
  }
  private visibleItem(list: ListModel, itemId: string): Action {
    if (!itemId) return undefined;
    return list.visibleItems.filter(action => action.id === itemId)[0];
  }
}
