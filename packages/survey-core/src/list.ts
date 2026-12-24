import { property } from "./decorators";
import { ActionContainer } from "./actions/container";
import { Action, BaseAction, IAction } from "./actions/action";
import { IListModel } from "./actions/list-model";
import { toCssClasses } from "./utils/cssClassBuilder";
import { ElementHelper } from "./element-helper";
import { classesToSelector, getFirstVisibleChild, getRootNode } from "./utils/dom-utils";
import { normalizeTextForSearch } from "./helpers";
import { IsTouch } from "./utils/devices";
import { getScrollBehavior } from "./utils/reduced-motion";

export let defaultListCss = {
  root: "sv-list__container",
  item: "sv-list__item",
  searchClearButtonIcon: "sv-list__filter-clear-button",
  loadingIndicator: "sv-list__loading-indicator",
  itemSelected: "sv-list__item--selected",
  itemGroup: "sv-list__item--group",
  itemGroupSelected: "sv-list__item--group-selected",
  itemWithIcon: "sv-list__item--with-icon",
  itemDisabled: "sv-list__item--disabled",
  itemFocused: "sv-list__item--focused",
  itemHovered: "sv-list__item--hovered",
  itemTextWrap: "sv-list__item-text--wrap",
  itemIcon: "sv-list__item-icon",
  itemCustomValue: "sv-list-item--custom-value",
  itemMarkerIcon: "sv-list-item__marker-icon",
  itemSeparator: "sv-list__item-separator",
  itemBody: "sv-list__item-body",
  itemsContainer: "sv-list",
  itemsContainerFiltering: "sv-list--filtering",
  filter: "sv-list__filter",
  filterBox: "sv-list-filter__box",
  filterIcon: "sv-list__filter-icon",
  filterInput: "sv-list__input",
  emptyContainer: "sv-list__empty-container",
  emptyText: "sv-list__empty-text"
};
export class ListModel<T extends BaseAction = Action> extends ActionContainer<T> {
  private listContainerHtmlElement: HTMLElement;
  private loadingIndicatorValue: T;
  private onFilterStringChangedCallback: (text: string) => void;
  private onTextSearchCallback: (item: IAction, textToSearch: string) => boolean;

  @property({
    defaultValue: true,
    onSet: (newValue: boolean, target: ListModel<T>) => {
      target.onSet();
    }
  }) searchEnabled: boolean;
  @property({ defaultValue: false }) showFilter: boolean;
  @property({ defaultValue: false }) forceShowFilter: boolean;
  @property({ defaultValue: false }) isExpanded: boolean;
  @property({}) selectedItem: IAction;
  @property() focusedItem: T;
  @property({
    onSet: (_, target: ListModel<T>) => {
      target.onFilterStringChanged(target.filterString);
    }
  }) filterString: string;
  @property({ defaultValue: false }) hasVerticalScroller: boolean;
  @property({ defaultValue: true }) isAllDataLoaded: boolean;
  @property({ defaultValue: false }) showSearchClearButton: boolean;
  @property({ defaultValue: true }) renderElements: boolean;
  @property({ defaultValue: false }) textWrapEnabled: boolean;
  @property({ defaultValue: "sv-list-item-content" }) itemComponent: string;
  @property({ defaultValue: "listbox" }) listRole: string;
  @property({ defaultValue: "option" }) listItemRole: string;
  @property() listAriaLabel: string;
  @property({ defaultValue: false }) disableSearch: boolean;
  @property({ defaultValue: "sv-list-loading" }) loadingComponent: string;
  // Opt-in, for a list whose items hold the focus: a focused item and a hovered one look the same, so the
  // last input picks the one item that is painted. The item under the pointer takes the focus from another
  // item of the list (never from outside it), and a key press takes the highlight from the hovered item.
  @property({ defaultValue: false }) focusFollowsPointer: boolean;

  public static MINELEMENTCOUNT: number = 10;
  public scrollHandler: (e?: any) => void;
  public loadingIndicatorVisibilityObserver: (isVisible: boolean) => void;
  public areSameItemsCallback: (item1: IAction, item2: IAction) => boolean;
  // In design mode, drawn instead of this list's own actions. A filter or a disabled search keeps the list's own items.
  public renderedActionsCallback: () => Array<T>;

  private hasText(item: T, filterStringInLow: string): boolean {
    if (!filterStringInLow) return true;
    const text = item.title || "";
    if (this.onTextSearchCallback) return this.onTextSearchCallback(item, filterStringInLow);
    const textNormalized = normalizeTextForSearch(text, "filter");
    const filterNormalized = normalizeTextForSearch(filterStringInLow, "filter");
    return textNormalized.indexOf(filterNormalized) > -1;
  }
  public isItemVisible(item: T): boolean {
    if (item.id === this.loadingIndicator.id) return item.visible;
    if (this.disableSearch) return item.visible;
    return item.visible && this.hasText(item, this.filterString);
  }

  protected getRenderedActions(): Array<T> {
    const inDesignMode = !!(<any>this.locOwner)?.isDesignMode;
    if (inDesignMode && this.renderedActionsCallback && !this.filterString && !this.disableSearch) {
      const actions = this.renderedActionsCallback();
      if (actions) return actions.filter(item => item.visible !== false);
    }
    let actions = super.getRenderedActions();

    if (this.filterString) {
      let newActions: Array<T> = [];
      actions.forEach(action => {
        newActions.push(action);
        if (action.items) {
          action.items.forEach(item => {
            const a = new Action(item);
            if (!a.iconName) { a.iconName = action.iconName; }
            newActions.push(a as IAction as T);
          });
        }
      });
      return newActions;
    }

    return actions;
  }
  public get visibleItems(): Array<T> {
    return this.actions.filter(item => this.isItemVisible(item));
  }
  private onFilterStringChanged(text: string) {
    if (!!this.onFilterStringChangedCallback) {
      this.onFilterStringChangedCallback(text);
    }
    this.raiseUpdate({ needUpdateIsEmpty: true });
  }
  protected getIsEmpty(): boolean {
    return !this.renderedActions.some(action => this.isItemVisible(action));
  }
  private scrollToItem(classes: string, ms = 0): void {
    setTimeout(() => {
      if (!this.listContainerHtmlElement) return;

      const item = this.listContainerHtmlElement.querySelector(classesToSelector(classes));
      if (item) {
        setTimeout(() => {
          item.scrollIntoView({ behavior: getScrollBehavior(), block: "nearest", inline: "start" });
        }, ms);
      }
    }, ms);
  }

  constructor(
    items: Array<IAction> | IListModel,
    public onSelectionChanged?: (item: T, ...params: any[]) => void,
    public allowSelection?: boolean,
    selectedItem?: IAction,
    public elementId?: string
  ) {
    super();
    if (Object.keys(items).indexOf("items") !== -1) {
      const options = (items as any) as IListModel;
      Object.keys(options).forEach((key: keyof IListModel) => {
        switch(key) {
          case "items": break;
          case "onFilterStringChangedCallback":
            this.setOnFilterStringChangedCallback(options.onFilterStringChangedCallback);
            break;
          case "onTextSearchCallback":
            this.setOnTextSearchCallback(options.onTextSearchCallback);
            break;
          default:
            (this as any)[key] = options[key];
        }
      });
      if ("items" in options) {
        this.setItems(options.items);
      }
      this.updateActionsIds();
    } else {
      this.setItems(items as Array<IAction>);
      this.selectedItem = selectedItem;
    }
  }
  public setOnFilterStringChangedCallback(callback: (text: string) => void): void {
    this.onFilterStringChangedCallback = callback;
  }
  public setOnTextSearchCallback(callback: (item: T, textToSearch: string) => boolean): void {
    this.onTextSearchCallback = callback;
  }
  public setItems(items: Array<IAction>, sortByVisibleIndex = true): void {
    this.runBulkUpdate(() => {
      super.setItems(items, sortByVisibleIndex);
      this.updateActionsIds();
      if (!this.isAllDataLoaded && !!this.actions.length) {
        this.actions.push(this.loadingIndicator);
      }
    });
  }
  private updateActionsIds(): void {
    if (this.elementId) {
      this.actions.forEach((action: IAction) => { action.elementId = this.elementId + action.id; });
    }
  }
  public setSearchEnabled(newValue: boolean): void {
    this.searchEnabled = newValue;
    this.showSearchClearButton = newValue;
  }
  protected onSet(): void {
    this.showFilter = this.searchEnabled && (this.forceShowFilter || (this.actions || []).length > ListModel.MINELEMENTCOUNT);
    super.onSet();
  }
  protected patchAction(action: T) {
    super.patchAction(action);
    this.patchInnerListModelCssClasses(action);
  }
  private patchInnerListModelCssClasses(action: BaseAction): void {
    const innerListModel = action.innerListModel;
    if (!innerListModel) return;
    innerListModel.cssClasses = this.cssClasses;
    (innerListModel.actions || []).forEach((subAction: BaseAction) => {
      this.patchInnerListModelCssClasses(subAction);
    });
  }
  protected getDefaultCssClasses() {
    return defaultListCss;
  }

  public onItemClick = (itemValue: T): void => {
    if (this.isItemDisabled(itemValue)) {
      return;
    }
    this.isExpanded = false;
    if (this.allowSelection) {
      this.selectedItem = itemValue;
    }
    if (!!this.onSelectionChanged) {
      this.onSelectionChanged(itemValue);
    }
    const action = (itemValue as IAction).action;
    if (!!action) {
      action(itemValue);
    }
  };

  protected popupAfterShowCallback(itemValue: T) {
    this.addScrollEventListener(() => {
      itemValue.hidePopup();
    });
  }

  public onItemHover = (itemValue: T): void => {
    this.mouseOverHandler(itemValue);
  };
  public onItemLeave(itemValue: T) {
    itemValue.hidePopupDelayed(this.subItemsHideDelay);
  }

  public isItemDisabled: (itemValue: T) => boolean = (itemValue: T) => {
    return itemValue.enabled !== undefined && !itemValue.enabled;
  };

  public getA11yItemAriaSelected: (itemValue: T) => "true" | "false" | undefined = (itemValue: T) => {
    if (this.listItemRole == "option") return this.isItemSelected(itemValue) ? "true" : "false";
    return undefined;
  };

  public getA11yItemAriaChecked: (itemValue: T) => "true" | "false" | undefined = (itemValue: T) => {
    if (this.listItemRole == "menuitemradio") return this.isItemSelected(itemValue) ? "true" : "false";
    return undefined;
  };

  public isItemSelected: (itemValue: T) => boolean = (itemValue: T) => {
    return this.areSameItems(this.selectedItem, itemValue);
  };

  public isItemFocused: (itemValue: T) => boolean = (itemValue: T) => {
    return this.areSameItems(this.focusedItem, itemValue);
  };
  protected areSameItems(item1: IAction, item2: IAction): boolean {
    if (!!this.areSameItemsCallback) return this.areSameItemsCallback(item1, item2);
    return !!item1 && !!item2 && item1.id == item2.id;
  }

  public getListClass: () => string = () => {
    return toCssClasses(
      this.cssClasses.itemsContainer,
      !!this.filterString && this.visibleActions.length !== this.visibleItems.length && this.cssClasses.itemsContainerFiltering
    );
  };
  public getItemClass: (itemValue: T) => string = (itemValue: T) => {
    const isSelected = this.isItemSelected(itemValue);
    let itemAppearance = itemValue["appearance"] ?? {};
    return toCssClasses(
      this.cssClasses.item,
      !!itemAppearance && !!itemAppearance.style && `${this.cssClasses.item}--${itemAppearance.style}`,
      !!itemValue.isLabel && this.cssClasses.itemLabel,
      !!itemValue.iconName && this.cssClasses.itemWithIcon,
      this.isItemDisabled(itemValue) && this.cssClasses.itemDisabled,
      this.isItemFocused(itemValue) && this.cssClasses.itemFocused,
      !itemValue.hasSubItems && isSelected && this.cssClasses.itemSelected,
      itemValue.hasSubItems && this.cssClasses.itemGroup,
      itemValue.hasSubItems && isSelected && this.cssClasses.itemGroupSelected,
      itemValue.isHovered && this.cssClasses.itemHovered,
      this.textWrapEnabled && this.cssClasses.itemTextWrap,
      itemValue.css
    );
  };

  public getItemStyle = (itemValue: any) => {
    const level: number = itemValue.level || 0;
    return {
      "--sjs-list-item-level": level + 1
    };
  };

  public get a11ya11y_input_ariaLabel(): string {
    return this.listAriaLabel;
  }
  public get filterStringPlaceholder(): string {
    return this.getLocalizationString("filterStringPlaceholder");
  }
  public get emptyMessage(): string {
    return this.isAllDataLoaded ? this.getLocalizationString("emptyMessage") : this.getLocalizationString("loadingData");
  }
  // loadingComponent is shown only while choices are loading. The no-data text stays in the list.
  public get loadingState(): "loading" | "empty" | "loaded" {
    if (!this.isEmpty) return "loaded";
    return this.isAllDataLoaded ? "empty" : "loading";
  }
  public get scrollableContainer(): HTMLElement {
    return this.listContainerHtmlElement.querySelector(classesToSelector(this.cssClasses.itemsContainer));
  }
  public get loadingIndicator(): T {
    if (!this.loadingIndicatorValue) {

      const _loadingIndicator = new Action({
        id: "loadingIndicator",
        title: this.getLocalizationString("loadingPage"),
        action: () => { },
        css: this.cssClasses.loadingIndicator
      });
      _loadingIndicator.initLoadingIndicatorVisibilityObserver(this.loadingIndicatorVisibilityObserver);
      this.loadingIndicatorValue = <T><any>(_loadingIndicator);
    }
    return this.loadingIndicatorValue;
  }

  public goToItems(event: KeyboardEvent): void {
    if (event.key === "ArrowDown" || event.keyCode === 40) {
      const currentElement = <HTMLElement>event.target;
      const container = currentElement.closest(classesToSelector(this.cssClasses.root));
      const listElement = container?.querySelector("ul");
      const firstChild = listElement && getFirstVisibleChild(listElement);
      if (!!listElement && !!firstChild) {
        ElementHelper.focusElement(firstChild);
        event.preventDefault();
      }
    }
  }
  public onMouseMove(event: MouseEvent): void {
    this.resetFocusedItem();
    if (this.focusFollowsPointer) {
      this.focusItemUnderPointer(<Element>event.target);
    }
  }
  private focusItemUnderPointer(target: Element): void {
    if (!target || typeof target.closest !== "function") return;
    const item = <HTMLElement>target.closest(classesToSelector(this.cssClasses.item));
    const items = item?.closest(classesToSelector(this.cssClasses.itemsContainer));
    if (!items || item.tabIndex < 0) return;
    const activeElement = getRootNode(item)?.activeElement;
    if (item === activeElement || !items.contains(activeElement)) return;
    item.focus({ preventScroll: true });
  }
  public onKeyDown(event: KeyboardEvent): void {
    if (this.focusFollowsPointer) {
      this.actions.forEach((action: T) => { if (action.isHovered) action.isHovered = false; });
    }
    const currentElement = <Element>event.target;
    if (event.key === "ArrowDown" || event.keyCode === 40) {
      ElementHelper.focusElement(ElementHelper.getNextElementPreorder(currentElement));
      event.preventDefault();
    } else if (event.key === "ArrowUp" || event.keyCode === 38) {
      ElementHelper.focusElement(ElementHelper.getNextElementPostorder(currentElement));
      event.preventDefault();
    }
  }
  public onPointerDown(event: PointerEvent, item: any) { }
  public refresh(): void { // used in popup
    if (this.filterString == "") {
      this.raiseUpdate({ needUpdateIsEmpty: true });
    }
    this.resetFocusedItem();
  }
  public onClickSearchClearButton(event: any) {
    event.currentTarget.parentElement.querySelector("input").focus();
    this.refresh();
  }
  public resetFocusedItem(): void {
    this.focusedItem = undefined;
  }
  public focusFirstVisibleItem(): void {
    if (!IsTouch) {
      this.focusedItem = this.visibleItems[0];
    }
  }
  public focusLastVisibleItem(): void {
    this.focusedItem = this.visibleItems[this.visibleItems.length - 1];
  }
  public initFocusedItem() {
    this.focusedItem = this.visibleItems.filter(item => item.visible && this.isItemSelected(item))[0];
    if (!this.focusedItem) {
      this.focusFirstVisibleItem();
    }
  }
  public focusNextVisibleItem(): void {
    if (!this.focusedItem) {
      this.initFocusedItem();
    } else {
      const items = this.visibleItems;
      const currentFocusedItemIndex = items.indexOf(this.focusedItem);
      const nextItem = items[currentFocusedItemIndex + 1];
      if (nextItem) {
        this.focusedItem = nextItem;
      } else {
        this.focusFirstVisibleItem();
      }
    }
  }
  public focusPrevVisibleItem(): void {
    if (!this.focusedItem) {
      this.initFocusedItem();
    } else {
      const items = this.visibleItems;
      const currentFocusedItemIndex = items.indexOf(this.focusedItem);
      const prevItem = items[currentFocusedItemIndex - 1];
      if (prevItem) {
        this.focusedItem = prevItem;
      } else {
        this.focusLastVisibleItem();
      }
    }
  }
  public selectFocusedItem(): void {
    !!this.focusedItem && this.onItemClick(this.focusedItem);
  }
  public initListContainerHtmlElement(htmlElement: HTMLElement): void {
    this.listContainerHtmlElement = htmlElement;
    // A list has no responsivity manager, so use the mount/unmount signal to batch updates:
    // synchronous while unmounted (SSR/initial render), debounced once mounted in the browser.
    // Without this, filtering a large list runs an O(n^2) update as each item's visibility change
    // triggers a synchronous getVisibleActions() pass.
    this.setUpdatesAsync(!!htmlElement);
  }
  public onItemRended(item: T, element: HTMLElement): void {
    if (this.isAllDataLoaded) return;

    if (item === this.actions[this.actions.length - 1] && !!this.listContainerHtmlElement) {
      this.hasVerticalScroller = ElementHelper.hasVerticalScroller(this.scrollableContainer);
    }

    if (item.id === this.loadingIndicator.id && element && this.loadingIndicator["intersectionVisibilityObserver"]) {
      this.loadingIndicator["intersectionVisibilityObserver"].observe(element);
    }
  }
  public scrollToFocusedItem(): void {
    this.scrollToItem(this.cssClasses.itemFocused);
  }
  public scrollToSelectedItem(): void {
    if (!!this.selectedItem && this.selectedItem.items && this.selectedItem.items.length > 0) {
      this.scrollToItem(this.cssClasses.itemGroupSelected, 110);
    } else {
      this.scrollToItem(this.cssClasses.itemSelected, 110);
    }
  }

  public setLoadingIndicatorVisibilityObserver(handler: (isVisible: boolean) => void): void {
    if (!!handler) {
      this.loadingIndicatorVisibilityObserver = handler;
    }
  }

  public addScrollEventListener(handler: (e?: any) => void): void {
    if (!!handler) {
      this.removeScrollEventListener();
      this.scrollHandler = handler;
    }
    if (!!this.scrollHandler) {
      this.scrollableContainer.addEventListener("scroll", this.scrollHandler);
    }
  }
  public removeScrollEventListener(): void {
    if (!!this.scrollHandler) {
      this.scrollableContainer.removeEventListener("scroll", this.scrollHandler);
    }
  }

  public dispose(): void {
    super.dispose();
    if (!!this.loadingIndicatorValue) {
      this.loadingIndicatorValue.dispose();
    }
    this.listContainerHtmlElement = undefined;
  }
}
