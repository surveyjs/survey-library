import type { ChangedKeys } from "../conditions/conditionProcessValue";
import { property, propertyArray } from "../decorators";
import { Base } from "../base";
import { ISurvey } from "../base-interfaces";
import { IAction, Action, BaseAction, IActionAppearance } from "./action";
import { toCssClasses } from "../utils/cssClassBuilder";
import { ILocalizableOwner, LocalizableString } from ".././localizablestring";
import { IElementIdOwner } from "../survey-id-generator";
import { mergeValues } from "../utils/utils";
import { debounce } from "../utils/taskmanager";
import { Scope } from "../utils/scope";
import { ActionBarCssClasses, defaultActionBarCss } from "./actionBarCss";

export type ContainerUpdateOptions = { needUpdateActions?: boolean, needUpdateIsEmpty?: boolean }

export class ActionContainer<T extends BaseAction = Action> extends Base implements ILocalizableOwner {
  public getMarkdownHtml(text: string, name: string, item?: any): string {
    return !!this.locOwner ? this.locOwner.getMarkdownHtml(text, name, item) : undefined;
  }
  public getRenderer(name: string): string {
    return !!this.locOwner ? this.locOwner.getRenderer(name) : null;
  }
  public getRendererContext(locStr: LocalizableString): any {
    return !!this.locOwner ? this.locOwner.getRendererContext(locStr) : locStr;
  }
  public getProcessedText(text: string): string {
    return this.locOwner ? this.locOwner.getProcessedText(text) : text;
  }
  public getLocale(): string {
    return !!this.locOwner ? this.locOwner.getLocale() : "";
  }
  public getSurvey(isLive: boolean = false): ISurvey {
    const lo: any = this.locOwner;
    return lo && lo.getSurvey ? lo.getSurvey(isLive) : null;
  }
  public getElementIdOwner(): IElementIdOwner {
    return this.elementIdOwner || (<any>this.locOwner)?.getElementIdOwner?.() || super.getElementIdOwner();
  }
  @propertyArray({}) visibleActions: Array<T> = [];
  @propertyArray({
    wrapSet: (target: ActionContainer<Action>, set: () => void) => {
      target.runBulkUpdate(set);
    },
    onSet: (_: any, target: ActionContainer<Action>) => {
      target.onSet();
    },
    onPush: (item: any, i: number, target: ActionContainer<Action>) => {
      target.onPush(item);
    },
    onRemove: (item: any, i: number, target: ActionContainer<Action>) => {
      target.onRemove(item);
    }
  })
    actions: Array<T>;
  private cssClassesValue: any;
  protected getRenderedActions(): Array<T> {
    return this.visibleActions;
  }

  @property({}) containerCss: string;
  public sizeMode: "default" | "small" = "default";
  private locOwnerValue: ILocalizableOwner;
  public get locOwner(): ILocalizableOwner { return this.locOwnerValue; }
  public set locOwner(val: ILocalizableOwner) {
    this.locOwnerValue = val;
    if (val) {
      this.assignRenderedIds();
    }
  }
  // Gives the actions their ids and nothing else: locOwner also controls how the texts render. It wins over
  // locOwner. Set it before locOwner and before the ids are read: an action keeps the id it has.
  private elementIdOwnerValue: IElementIdOwner;
  public get elementIdOwner(): IElementIdOwner { return this.elementIdOwnerValue; }
  public set elementIdOwner(val: IElementIdOwner) {
    this.elementIdOwnerValue = val;
    if (val) {
      this.assignRenderedIds();
    }
  }
  // Eagerly assign renderedId to every action so that id numbering follows
  // model-construction order (deterministic for SSR) rather than first-render
  // order (which can differ between server and client).
  // Without an id owner the actions wait for it: an id from the shared generator would stay for good.
  private assignRenderedIds(): void {
    if (!this.getElementIdOwner()) return;
    this.getAllActions().forEach(a => { void a.renderedId; });
  }
  @property({ defaultValue: true }) isEmpty: boolean;
  public locStrsChanged(changes?: ChangedKeys): void {
    super.locStrsChanged(changes);
    this.actions.forEach(item => {
      if (item.locTitle) item.locTitle.strChanged(changes);
      item.locStrsChanged(changes);
    });
  }

  public flushUpdates() {
    this.raiseUpdateCallback.flushSync();
  }
  // Updates are synchronous until the container is mounted (so SSR renders with the correct actions);
  // once mounted in the browser they are debounced/batched into a microtask.
  protected setUpdatesAsync(isAsync: boolean): void {
    this.raiseUpdateCallback.async = isAsync;
  }
  // Assigning n actions splices them in one by one, and each onPush/onRemove raises an update. While the
  // container is unmounted, updates run synchronously, so a bulk assignment made n passes over the array.
  // A bulk run collects the options of every raised update and raises one update when the outermost run ends.
  private bulkUpdateScope = new Scope();
  private pendingUpdateOptions: ContainerUpdateOptions;
  protected runBulkUpdate(func: () => void): void {
    try {
      this.bulkUpdateScope.run(func);
    } finally {
      if (!this.bulkUpdateScope.isActive && !!this.pendingUpdateOptions) {
        const options = this.pendingUpdateOptions;
        this.pendingUpdateOptions = undefined;
        this.raiseUpdate(options);
      }
    }
  }
  protected raiseUpdate(options?: { needUpdateActions?: boolean, needUpdateIsEmpty?: boolean }) {
    if (this.bulkUpdateScope.isActive) {
      this.pendingUpdateOptions = this.mergeUpdateOptions(options, this.pendingUpdateOptions ?? {});
      return;
    }
    const lastArguments = this.raiseUpdateCallback.getLastArguments();
    const lastOptions = ((lastArguments && lastArguments[0]) ?? {}) as ContainerUpdateOptions;
    this.raiseUpdateCallback.run(this.mergeUpdateOptions(options, lastOptions));
  }
  protected mergeUpdateOptions(nextOptions: ContainerUpdateOptions, prevOptions: ContainerUpdateOptions): ContainerUpdateOptions {
    const options = Object.assign({}, nextOptions);
    options.needUpdateActions = !!options.needUpdateActions || !!prevOptions.needUpdateActions;
    options.needUpdateIsEmpty = !!options.needUpdateIsEmpty || !!prevOptions.needUpdateIsEmpty;
    return options;
  }
  private raiseUpdateCallback = debounce((isResetInitialized) => {
    this.update(isResetInitialized);
  });
  protected update(options?: ContainerUpdateOptions) {
    if (options?.needUpdateActions) {
      this.updateVisibleActions();
    }
    if (options?.needUpdateIsEmpty) {
      this.updateIsEmpty();
    }
  }
  protected updateVisibleActions() {
    this.visibleActions = this.getVisibleActions();
  }
  private updateIsEmpty() {
    this.isEmpty = this.getIsEmpty();
  }
  protected getIsEmpty(): boolean {
    return this.visibleActions.length <= 0;
  }

  public getVisibleActions() {
    return this.actions.filter((action) => action.visible !== false);
  }

  protected onSet() {
    this.actions.forEach((action) => {
      this.patchAction(action);
    });
  }
  protected onPush(action: T) {
    this.patchAction(action);
    this.raiseUpdate({ needUpdateActions: true, needUpdateIsEmpty: true });
  }

  protected onRemove(action: T) {
    this.unPatchAction(action);
    this.raiseUpdate({ needUpdateActions: true, needUpdateIsEmpty: true });
  }

  protected onActionPropertyChanged(action: T, options: { name: string, newValue: any, oldValue: any }) {
    if (options.name == "_visible") {
      this.raiseUpdate({ needUpdateActions: true, needUpdateIsEmpty: true });
    }
  }
  protected onActionPropertyChangedCallback = this.onActionPropertyChanged.bind(this);
  protected patchAction(action: T) {
    this.setActionCssClasses(action);
    this.setActionAppearance(action);
    action.owner = this;
    action.onPropertyChanged.add(this.onActionPropertyChangedCallback);
  }
  protected unPatchAction(action: T) {
    action.owner = null;
    action.onPropertyChanged.remove(this.onActionPropertyChangedCallback);
  }

  private setActionCssClasses(item: T) {
    item.cssClasses = this.cssClasses;
  }

  public get hasActions(): boolean {
    return (this.actions || []).length > 0;
  }

  public get hasVisibleActions(): boolean {
    return !this.isEmpty;
  }

  public get renderedActions(): Array<T> {
    return this.getRenderedActions();
  }
  public getRootStyle() {
    return undefined;
  }
  public getRootCss(): string {
    const sizeModeClass = this.sizeMode === "small" ? this.cssClasses.smallSizeMode : this.cssClasses.defaultSizeMode;
    return toCssClasses(
      this.cssClasses.root + (!!sizeModeClass ? " " + sizeModeClass : "") + (!!this.containerCss ? " " + this.containerCss : ""),
      this.isEmpty && this.cssClasses.root + "--empty"
    );
  }
  protected getDefaultCssClasses(): any {
    return defaultActionBarCss;
  }
  protected getAllActions() {
    return this.actions;
  }
  public setCssClasses(val: ActionBarCssClasses, mergeWithDefault: boolean = true) {
    this.cssClassesValue = {};
    if (mergeWithDefault) {
      this.copyCssClasses(this.cssClassesValue, this.getDefaultCssClasses());
    }
    mergeValues(val, this.cssClasses);
    this.getAllActions().forEach((action: T) => {
      this.setActionCssClasses(action);
    });
  }
  public set cssClasses(val: ActionBarCssClasses) {
    this.setCssClasses(val);
  }
  public get cssClasses(): ActionBarCssClasses {
    if (!this.cssClassesValue) {
      this.cssClassesValue = this.getDefaultCssClasses();
    }
    return this.cssClassesValue;
  }
  private createAction(item: IAction): T {
    return <T>(item instanceof BaseAction ? item : this.createActionCore(this, item));
  }
  public createActionCallback: ((item: IAction) => Action) | null = null;
  protected createActionCore(owner: Base, item: IAction): Action {
    if (this.createActionCallback) return this.createActionCallback(item);
    return new Action(item);
  }
  public addAction(val: IAction, sortByVisibleIndex = true): T {
    const res: T = this.createAction(val);
    if (sortByVisibleIndex && !this.isActionVisible(res)) return res;
    const items = [].concat(this.actions, res);
    this.sortItems(items);
    this.actions = items;
    return res;
  }
  public removeActionById(id: string): boolean {
    const index = this.getActionIndexById(id);
    if (index < 0) return false;
    this.actions.splice(index, 1);
    return true;
  }
  public setItems(items: Array<IAction>, sortByVisibleIndex = true): void {
    this.runBulkUpdate(() => {
      const newActions: Array<T> = [];
      items.forEach(item => {
        if (!sortByVisibleIndex || this.isActionVisible(item)) {
          newActions.push(this.createAction(item));
        }
      });
      if (sortByVisibleIndex) {
        this.sortItems(newActions);
      }
      this.actions = newActions;
    });
  }
  private sortItems(items: Array<IAction>): void {
    if (this.hasSetVisibleIndex(items)) {
      items.sort(this.compareByVisibleIndex);
    }
  }
  private hasSetVisibleIndex(items: Array<IAction>): boolean {
    for (let i = 0; i < items.length; i ++) {
      const index = items[i].visibleIndex;
      if (index !== undefined && index >= 0) return true;
    }
    return false;
  }
  private compareByVisibleIndex(first: IAction, second: IAction): number {
    return first.visibleIndex - second.visibleIndex;
  }
  private isActionVisible(item: IAction): boolean {
    return item.visibleIndex >= 0 || item.visibleIndex === undefined;
  }
  @property({ defaultValue: 300 }) subItemsShowDelay: number;
  @property({ defaultValue: 300 }) subItemsHideDelay: number;
  protected popupAfterShowCallback(itemValue: T): void {

  }

  public mouseOverHandler(itemValue: T): void {
    itemValue.isHovered = true;
    let needToShowPopup = false;
    let otherPopupVisible = false;
    this.actions.forEach(action => {
      if (action === itemValue && !!itemValue.popupModel) {
        needToShowPopup = true;
      }
      if (action.popupModel && action.popupModel.isVisible) {
        otherPopupVisible = true;
      }
    });
    if (needToShowPopup) {
      const delay = otherPopupVisible ? Math.max(this.subItemsShowDelay, this.subItemsHideDelay) : this.subItemsShowDelay;
      itemValue.showPopupDelayed(delay);
      this.popupAfterShowCallback(itemValue);
    }
  }

  public initResponsivityManager(container: HTMLDivElement, delayedUpdateFunction?: (callback: () => void) => void): void {
    this.setUpdatesAsync(true);
    return;
  }
  public resetResponsivityManager(): void {
    this.setUpdatesAsync(false);
  }
  public getActionById(id: string): T {
    const index = this.getActionIndexById(id);
    return index > -1 ? this.actions[index] : null;
  }
  private getActionIndexById(id: string): number {
    for (var i = 0; i < this.actions.length; i++) {
      if (this.actions[i].id === id) return i;
    }
    return -1;
  }
  public dispose(): void {
    super.dispose();
    this.resetResponsivityManager();
    this.actions.forEach(action => action.dispose());
    this.actions.length = 0;
  }
  private setActionAppearance(action: T): void {
    if (this.actionAppearance) {
      action.setPredefinedAppearance(this.actionAppearance);
    }
  }
  private actionAppearance: IActionAppearance;
  public setActionsAppearance(appearance: IActionAppearance): void {
    this.actionAppearance = appearance;
    this.getAllActions().forEach(action => {
      this.setActionAppearance(action);
    });
  }
}
