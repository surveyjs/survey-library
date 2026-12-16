import { Base } from "./base";
import { Action } from "./actions/action";
import { ListModel } from "./list";
import { createTimeItems, parseTimeMinutes, timeItemMatches } from "./time-helper";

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
