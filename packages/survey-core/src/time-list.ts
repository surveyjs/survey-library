import { Base } from "./base";
import { Action } from "./actions/action";
import { ListModel } from "./list";
import { createTimeItems, filterTimeItemsAfter, timeItemMatches } from "./time-helper";

export interface ITimeListUpdate {
  min: string;
  max: string;
  step: number;
  hasSeconds: boolean;
  format: (value: string) => string;
  selectedId: string;
  // Text from the field that narrows the list; undefined leaves the list's own search as it is
  filter?: string;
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
  // A search box over the list (the phone sheet): it is shown for any number of slots
  public setSearchEnabled(enabled: boolean): void {
    if (this.listValue.searchEnabled === enabled && this.listValue.forceShowFilter === enabled) return;
    this.listValue.forceShowFilter = enabled;
    this.listValue.setSearchEnabled(enabled);
    if (!enabled)this.listValue.filterString = "";
  }
  public resetSearch(): void {
    this.listValue.filterString = "";
  }
  public setCssClasses(classes: any): void {
    if (!!classes)this.listValue.cssClasses = classes;
  }
  public update(options: ITimeListUpdate): void {
    const items = filterTimeItemsAfter(createTimeItems(options.min, options.max, options.step, options.hasSeconds, options.format), options.after);
    const itemsStamp = items.map(item => item.value + "\n" + item.text).join("\n");
    if (itemsStamp !== this.itemsStamp) {
      this.itemsStamp = itemsStamp;
      this.listValue.setItems(items.map(item => new Action({ id: item.value, title: item.text, disableTabStop: true })), false);
    }
    const selectedId = this.listValue.selectedItem?.id;
    const selected = this.listValue.actions.filter(action => action.id === options.selectedId)[0];
    this.listValue.selectedItem = selected;
    if (options.filter === undefined) {
      if (!!options.scroll && !!selected && this.listValue.isItemVisible(selected) && (!!options.forceScroll || selected.id !== selectedId)) {
        this.listValue.scrollToSelectedItem();
      }
      return;
    }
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
