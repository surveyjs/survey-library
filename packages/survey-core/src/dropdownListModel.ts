import { IAction } from "./actions/action";
import { ActionContainer } from "./actions/container";
import { Base } from "./base";
import { IDropdownMenuOptions } from "./base-interfaces";
import { DropdownEditorButtons, DropdownRenderState } from "./dropdownRenderState";
import { DomDocumentHelper, DomWindowHelper } from "./global_variables_utils";
import { Helpers, normalizeTextForSearch } from "./helpers";
import { ItemValue } from "./itemvalue";
import { property } from "./decorators";
import { ListModel } from "./list";
import { IListModel } from "./actions/list-model";
import { LocalizableString } from "./localizablestring";
import { IPopupOptionsBase, PopupModel } from "./popup";
import { Question } from "./question";
import { QuestionSelectBase } from "./question_baseselect";
import { settings } from "./settings";
import { ISurveyRuntimeSettings, getRuntimeSettingsOfSurvey } from "./survey-settings";
import { SurveyModel } from "./survey";
import { CreateCustomChoiceItemEvent } from "./survey-events-api";
import { toCssClasses } from "./utils/cssClassBuilder";
import { IsTouch, calculateIsTablet } from "./utils/devices";
import { classesToSelector } from "./utils/dom-utils";
import { doKey2ClickBlur, doKey2ClickUp } from "./utils/key2click";
import { Scope, ValueScope } from "./utils/scope";

export class DropdownListModel extends Base {
  readonly minPageSize = 25;
  readonly loadingItemHeight = 40;
  timer: any = undefined;
  private htmlCleanerElement: HTMLDivElement;

  private _markdownMode = false;
  private skipListFilterUpdateScope = new ValueScope<boolean>(false);
  private loadedPageScope = new Scope();
  private showForFilterScope = new Scope();
  private _popupModel: PopupModel;
  private renderStateValue: DropdownRenderState;
  private ownEditorButtons: DropdownEditorButtons;
  private filteredItems: Array<ItemValue> = undefined;
  @property({ defaultValue: false }) focused: boolean;
  private get focusFirstInputSelector(): string {
    return this.getFocusFirstInputSelector();
  }
  protected get selectedItemSelector(): string {
    return classesToSelector(this.listModel.cssClasses.itemSelected);
  }
  protected get itemSelector(): string {
    return classesToSelector(this.listModel.cssClasses.item);
  }
  protected getFocusFirstInputSelector(): string {
    if (IsTouch) {
      return this.isValueEmpty(this.question.value) ? this.itemSelector : this.selectedItemSelector;
    } else {
      return (!this.listModel.showFilter && !!this.question.value) ? this.selectedItemSelector : "";
    }
  }
  private itemsSettings: { skip: number, take: number, totalCount: number, items: any[] } = { skip: 0, take: 0, totalCount: 0, items: [] };
  private choicesListVersion = 0;
  private choicesListPendingRequests = 0;
  protected listModel: ListModel<ItemValue>;
  protected listModelFilterStringChanged = (newValue: string) => {
    if (this.filterString !== newValue) {
      this.filterString = newValue;
      if (!this.choicesLazyLoadEnabled) {
        this.processCustomValue();
      }
    }
  };
  // The chevron and clear buttons belong to the question, so a closed control renders them without a model.
  public get editorButtons(): ActionContainer {
    const question: any = this.question;
    if (!!question.getDropdownLocCaption) return question.dropdownEditorButtons;
    if (!this.ownEditorButtons) {
      this.ownEditorButtons = new DropdownEditorButtons(this.question, this.locSelectCaption, this.locClearCaption, () => this);
    }
    return this.ownEditorButtons;
  }
  protected get renderState(): DropdownRenderState {
    if (!this.renderStateValue) {
      this.renderStateValue = this.createRenderState();
    }
    return this.renderStateValue;
  }
  protected createRenderState(): DropdownRenderState {
    return new DropdownRenderState(this.question, this);
  }

  private resetItemsSettings() {
    // A reset starts a new list: pages requested for the previous one are ignored.
    this.choicesListVersion++;
    this.choicesListPendingRequests = 0;
    this.itemsSettings.skip = 0;
    this.itemsSettings.take = Math.max(this.minPageSize, this.question.choicesLazyLoadPageSize);
    this.itemsSettings.totalCount = 0;
    this.itemsSettings.items = [];
  }
  private setItems(items: Array<any>, totalCount: number) {
    const append = this.itemsSettings.items.length > 0;
    this.itemsSettings.items = [].concat(this.itemsSettings.items, items);
    this.itemsSettings.totalCount = totalCount;
    this.listModel.isAllDataLoaded = this.choicesLazyLoadEnabled && this.itemsSettings.items.length == this.itemsSettings.totalCount;
    this.applyLoadedChoices(items, append);
  }
  // A later page is appended. Assigning the whole list would build new choice items for the rows
  // already on screen. The list keys those rows by the choice item, and the loading row keeps its
  // key, so the new page is inserted above it and the scroll position jumps to keep it in view.
  private applyLoadedChoices(items: Array<any>, append: boolean): void {
    const question = <QuestionSelectBase>this.question;
    if (!append) {
      question.choices = this.itemsSettings.items;
      return;
    }
    const itemType = (<any>question).getItemValueType();
    const loaded = items.map(item => item instanceof ItemValue ? item : Base.createItemValue(item, itemType));
    if (loaded.length === 0) return;
    question.choices.splice(question.choices.length, 0, ...loaded);
  }
  private _loadQuestionChoices(callbackAfterItemsLoaded?: () => void) {
    const _filterString = this.filterString;
    // Read before the request: a synchronous setItems runs before skip moves to the next page.
    const isFirstPage = this.itemsSettings.skip === 0;
    this.listModel.isAllDataLoaded = false;
    this.setIsChoicesLoading(true);
    const choicesListVersion = this.choicesListVersion;
    this.choicesListPendingRequests++;
    this.question.survey.loadQuestionChoices({
      question: this.question,
      filter: this.filterString,
      skip: this.itemsSettings.skip,
      take: this.itemsSettings.take,
      setItems: (items: Array<any>, totalCount: number) => {
        if (choicesListVersion !== this.choicesListVersion) {
          // A pending request of the current list ends the loading when it is answered. Without one,
          // no answer may follow, and the question isn't ready until loading ends.
          if (!this.choicesListPendingRequests) {
            this.setIsChoicesLoading(false);
          }
          return;
        }
        this.choicesListPendingRequests = Math.max(0, this.choicesListPendingRequests - 1);
        // A loaded page is measured once, here. A reset measurement from updateItems on every page can run
        // before the renderer applies the reset height, and then the popup grows to its CSS cap.
        this.loadedPageScope.run(() => this.setItems(items || [], totalCount || 0));
        this.popupRecalculatePosition(isFirstPage);
        if (!!callbackAfterItemsLoaded) {
          callbackAfterItemsLoaded();
        }
        this.loadedPageScope.run(() => this.processCustomValue(_filterString));
        this.setIsChoicesLoading(this.choicesListPendingRequests > 0);
      }
    });
    this.itemsSettings.skip += this.itemsSettings.take;
  }

  private setIsChoicesLoading(newValue: boolean) {
    if (!!this.question.setIsChoicesLoading) {
      this.question.setIsChoicesLoading(newValue);
    }
  }

  private getQuestionRuntimeSettings(): ISurveyRuntimeSettings {
    return getRuntimeSettingsOfSurvey(!!this.question ? this.question.survey : undefined);
  }
  private processCustomValue(newValue?: string) {
    if (!this.allowCustomChoices) return;

    const value = newValue || this.filterString;
    const runtimeSettings = this.getQuestionRuntimeSettings();
    const item = this.listModel.getVisibleActions().filter(action => Helpers.checkIfValuesEqual(action.text, value, { ignoreOrder: false, caseSensitive: false, settings: runtimeSettings }))[0];
    if (!!item) {
      this.customValue = undefined;
    } else {
      this.customValue = value;
      this.updateItems();
      this.listModel.focusFirstVisibleItem();
    }
  }
  private updateQuestionChoices(callbackAfterItemsLoaded?: () => void): void {
    const isUpdate = (this.itemsSettings.skip + 1) < this.itemsSettings.totalCount;
    if (!this.itemsSettings.skip || isUpdate) {

      this.resetTimer();
      if (!!this.filterString && settings.dropdownSearchDelay > 0) {
        this.timer = setTimeout(() => {
          this._loadQuestionChoices(callbackAfterItemsLoaded);
        }, settings.dropdownSearchDelay);
      } else {
        this._loadQuestionChoices(callbackAfterItemsLoaded);
      }
    }
  }

  private resetTimer(): void {
    if (!!this.timer) {
      clearTimeout(this.timer);
      this.timer = undefined;
    }
  }

  private updatePopupFocusFirstInputSelector() {
    this._popupModel.focusFirstInputSelector = this.focusFirstInputSelector;
  }

  private getDropdownMenuOptions(): IDropdownMenuOptions {
    const windowWidth = DomWindowHelper.getInnerWidth();
    const windowHeight = DomWindowHelper.getInnerHeight();
    const isTablet = calculateIsTablet(windowWidth, windowHeight);

    let menuType: "overlay" | "popup" | "dropdown" = "dropdown";
    let deviceType: "mobile" | "tablet" | "desktop" = "desktop";
    if (IsTouch) {
      menuType = "popup";
      deviceType = isTablet ? "tablet" : "mobile";
    }

    return <IDropdownMenuOptions>{
      menuType: menuType,
      deviceType: deviceType,
      hasTouchScreen: IsTouch,
      screenHeight: windowHeight,
      screenWidth: windowWidth
    };
  }

  private checkFocusRemainsWithinComponent(event: any): boolean {
    if (!this.question.cssClasses.root || !event?.target) return false;

    const rootElement = event.target.closest(classesToSelector(this.question.cssClasses.root));
    return (rootElement && rootElement.contains(event.relatedTarget));
  }

  protected createPopup(): void {
    const popupOptions: IPopupOptionsBase = { verticalPosition: "bottom", horizontalPosition: "center", showPointer: false };
    this._popupModel = new PopupModel("sv-list", { model: this.listModel }, popupOptions);
    this._popupModel.displayMode = IsTouch ? "overlay" : "popup";
    this._popupModel.positionMode = "fixed";
    this._popupModel.isFocusedContainer = false;
    this._popupModel.isFocusedContent = IsTouch;
    this._popupModel.setWidthByTarget = !IsTouch;
    this._popupModel.shouldUpdatePositionOnScroll = () => {
      const survey = <SurveyModel>this.question?.survey;
      return !!survey && survey.updateDropdownPopupPositionOnScroll === true;
    };
    this._popupModel.locale = this.question.getLocale();
    this.updatePopupFocusFirstInputSelector();
    this.listModel.registerPropertyChangedHandlers(["showFilter"], () => {
      this.updatePopupFocusFirstInputSelector();
    });
    this._popupModel.onVisibilityChanged.add((_, option: { isVisible: boolean }) => {
      this.popupVisibilityChanged(option.isVisible);
      const chevronButton = this.editorButtons.getActionById("chevron");
      if (!!chevronButton) {
        chevronButton.popupActive = option.isVisible;
      }
    });
  }

  private popupVisibilityChanged(isVisible: boolean) {
    if (isVisible) {
      this.listModel.renderElements = true;
      if (!this.filterString) {
        this.listModel.filterString = "";
      }
    }
    if (isVisible && this.choicesLazyLoadEnabled) {
      this.listModel.actions = [];
      this.listModel.isAllDataLoaded = false;
      if (!this.showForFilterScope.isActive) {
        this.resetItemsSettings();
        this.updateQuestionChoices();
      }
    }

    if (isVisible) {
      this.updatePopupFocusFirstInputSelector();

      const dropdownMenuOptions = this.getDropdownMenuOptions();
      this.question.processOpenDropdownMenu(dropdownMenuOptions);
      const displayModeUpdated = this._popupModel.updateDisplayMode(dropdownMenuOptions.menuType);
      if (displayModeUpdated) {
        this.listModel.setSearchEnabled(this.inputAvailable && dropdownMenuOptions.menuType !== "dropdown");
      }

      if (!!this.question.onOpenedCallBack) {
        this.question.onOpenedCallBack();
      }
    }
    if (!isVisible) {
      this.onHidePopup();
    }
    this.ariaExpanded = isVisible ? "true" : "false";
    this.question.processPopupVisiblilityChanged(this.popupModel, isVisible);
  }

  private setFilterStringToListModel(newValue: string): void {
    this.listModel.filterString = newValue;
    this.listModel.resetFocusedItem();
    if (this.question.selectedItem && this.question.selectedItem.text.indexOf(newValue) >= 0) {
      this.listModel.focusedItem = <any>this.getAvailableItems().filter(item => item.id == this.question.selectedItem.value)[0];
      if (this.listModel.filterString) {
        this.listModel.actions.map(a => a.selectedValue = false);
      }

      return;
    }
    if (!this.listModel.focusedItem || !this.listModel.isItemVisible(this.listModel.focusedItem)) {
      this.listModel.focusFirstVisibleItem();
    }
  }

  private setTextWrapEnabled(newValue: boolean): void {
    this.listModel.textWrapEnabled = newValue;
  }

  protected popupRecalculatePosition(isResetHeight: boolean): void {
    this.popupModel.recalculatePositionAfterRender(isResetHeight);
  }

  protected onHidePopup(): void {
    if (this.choicesLazyLoadEnabled) {
      this.resetItemsSettings();
    }
    this.customValue = undefined;
    this.resetCustomItemValue();
    this.resetKeyboardPreviewState();
  }

  // Same rows a radio or checkbox group renders. In design mode the popup list draws this
  // array, so a drag that reorders it moves those rows too. A custom choice the respondent
  // is typing is not one of them, so it stays at the end of the list.
  protected getRenderedQuestionChoices(): Array<ItemValue> {
    const choices = (this.question as QuestionSelectBase).renderedChoices;
    if (this.allowCustomChoices && this.customItemValue.visible && choices.indexOf(this.customItemValue) < 0) {
      return choices.concat(this.customItemValue);
    }
    return choices;
  }
  protected getAvailableItems(): Array<ItemValue> {
    if (this.allowCustomChoices) {
      return [].concat(this.question.visibleChoices, [this.customItemValue]);
    }
    return this.question.visibleChoices;
  }
  protected setOnTextSearchCallbackForListModel(listModel: ListModel<ItemValue>) {
    listModel.setOnTextSearchCallback((item: ItemValue, textToSearch: string) => {
      if (item.id === this.customItemValue.id) return item.visible;
      if (this.filteredItems) return this.filteredItems.indexOf(item) >= 0;

      const text = normalizeTextForSearch(item.text, "filter");
      const search = normalizeTextForSearch(textToSearch, "filter");
      const index = text.indexOf(search);
      return this.question.searchMode == "startsWith" ? index == 0 : index > -1;
    });
  }
  protected createListModel(): ListModel<ItemValue> {
    const visibleItems = this.getAvailableItems();
    let _onSelectionChanged = this.onSelectionChanged;
    if (!_onSelectionChanged) {
      _onSelectionChanged = (item: IAction) => {
        this.setQuestionValue(item);
        this.popupModel.hide();
      };
    }
    const listOptions: IListModel = {
      items: visibleItems,
      onSelectionChanged: _onSelectionChanged,
      allowSelection: false,
      locOwner: this.question,
      elementId: this.listElementId
    };
    const res = new ListModel<ItemValue>(listOptions);
    res.renderedActionsCallback = () => this.getRenderedQuestionChoices();
    this.setOnTextSearchCallbackForListModel(res);
    res.renderElements = false;
    res.forceShowFilter = this.question.choicesLazyLoadEnabled || this.question.allowCustomChoices;
    res.areSameItemsCallback = (item1: IAction, item2: IAction): boolean => {
      return item1 === item2;
    };
    const baseIsItemFocused = res.isItemFocused.bind(res);
    res.isItemFocused = (action: ItemValue): boolean => {
      return (this.isListFocusedByKeyboard || !!this.filterString) && baseIsItemFocused(action);
    };
    return res;
  }

  private setQuestionValue(item: IAction) {
    let selectedItem = item;
    if (this.allowCustomChoices && item.id === this.customItemValue.id) {
      const newChoice = this.createCustomItem();
      selectedItem = newChoice;
    }
    if (!!selectedItem) {
      this.question.selectItem(selectedItem);
      this.resetFilterString();
      if (this.searchEnabled) {
        this.applyInputString(selectedItem as ItemValue);
      }
    }
  }

  protected resetListKeyboardHighlightState(): void {
    this.listModel.actions.forEach(action => {
      const item = action as ItemValue;
      if (typeof item.selectedValue === "boolean") {
        item.selectedValue = undefined;
      }
    });
    this.listModel.resetFocusedItem();
    this.ariaActivedescendant = undefined;
  }

  protected resetKeyboardPreviewState(): void {
    this.isListFocusedByKeyboard = false;
    this.question.suggestedItem = null;
    this.resetListKeyboardHighlightState();
  }

  protected selectAvailableItem(): boolean {
    if (!IsTouch && settings.dropdownSaveOnOutsideClick && this.popupModel.isVisible) {
      const visibleItems = this.listModel.visibleItems;
      if (visibleItems.length > 0) {
        this.listModel.onItemClick(visibleItems[0]);
        return true;
      }
    }
    return false;
  }

  protected createCustomItem(): ItemValue {
    const newChoice = new ItemValue(this.customValue);
    const options: CreateCustomChoiceItemEvent = {
      item: newChoice,
      question: this.question as QuestionSelectBase,
      allow: true
    };
    this.question.survey.createCustomChoiceItem(options);
    if (!options.allow) {
      this.clear();
      return null;
    }

    this.question.customChoices.push(newChoice);
    this.customValue = undefined;
    this.updateItems();
    return newChoice;
  }

  protected updateAfterListModelCreated(model: ListModel<ItemValue>): void {
    model.isItemSelected = (action: ItemValue) => {
      if (action.selectedValue === true) return true;
      if (action.selectedValue === false && this.question.suggestedItem) return false;
      return !!this.question.isItemSelected(action);
    };
    model.isAllDataLoaded = !this.choicesLazyLoadEnabled;
    model.disableSearch = this.choicesLazyLoadEnabled;
    model.actions.forEach(a => a.disableTabStop = true);
    model.setOnFilterStringChangedCallback(this.listModelFilterStringChanged);
    model.setLoadingIndicatorVisibilityObserver((isVisible: boolean) => {
      if (isVisible) {
        this.updateQuestionChoices();
      }
    });
  }
  protected getPopupCssClasses(): string { return "sv-single-select-list"; }
  public updateCssClasses(popupCssClass: string, listCssClasses: any): void {
    this.popupModel.cssClass = toCssClasses(popupCssClass, this.getPopupCssClasses());
    this.listModel.cssClasses = listCssClasses;
  }
  protected resetFilterString(updateList = false): void {
    if (!!this.filterString) {
      this.skipListFilterUpdateScope.run(!updateList, () => { this.filterString = undefined; });
    }
    this.inputString = null;
    this.hintString = "";
  }
  public clear(): void {
    this.customValue = undefined;
    this.resetFilterString();
  }
  protected onSetFilterString(): void {
    this.filteredItems = undefined;
    if (this.skipListFilterUpdateScope.value) return;
    if (!this.filterString && !this.popupModel.isVisible) return;
    const options = { question: this.question, choices: this.getAvailableItems(), filter: this.filterString, filteredChoices: undefined as Array<ItemValue> };
    (this.question.survey as SurveyModel).onChoicesSearch.fire(this.question.survey as SurveyModel, options);
    this.filteredItems = options.filteredChoices;

    if (!!this.filterString && !this.popupModel.isVisible) {
      // The list for the new filter is requested below, once.
      this.showForFilterScope.run(() => this.popupModel.show());
    }
    const updateAfterFilterStringChanged = () => {
      this.setFilterStringToListModel(this.filterString);
      if (this.filterString)this.applyHintString();
      this.popupRecalculatePosition(true);
    };

    if (this.choicesLazyLoadEnabled) {
      this.resetItemsSettings();
      this.updateQuestionChoices(updateAfterFilterStringChanged);
    } else {
      updateAfterFilterStringChanged();
    }
  }
  public get isAllDataLoaded(): boolean {
    return !!this.itemsSettings.totalCount && this.itemsSettings.items.length == this.itemsSettings.totalCount;
  }

  public loadQuestionChoices(callbackAfterItemsLoaded?: () => void) {
    if (this.isAllDataLoaded) return;

    this._loadQuestionChoices(callbackAfterItemsLoaded);
  }

  public get markdownMode(): boolean {
    return this._markdownMode;
  }

  public get needRenderInput(): boolean {
    return this.renderState.needRenderInput;
  }

  public updateCustomItemValue(): void {
    if (this.customValue) {
      this.customItemValue.text = this.getCustomItemText(this.customValue);
      this.customItemValue.visible = true;
    } else {
      this.resetCustomItemValue();
    }
  }

  private resetCustomItemValue(): void {
    this.customItemValue.text = "";
    this.customItemValue.visible = false;
  }

  private _customItemValue: ItemValue;
  public get customItemValue(): ItemValue {
    if (!this._customItemValue) {
      this._customItemValue = new ItemValue("newCustomItem", this.getCustomItemText(this.customValue));
      this._customItemValue.css = this.listModel.cssClasses.itemCustomValue;
    }
    return this._customItemValue;
  }
  private getCustomItemText(value: string): string {
    const questionText = (this.question as any).createCustomChoiceText;
    if (questionText) {
      return questionText.replace("{0}", value);
    }
    return this.getLocalizationFormatString("createCustomItem", value);
  }
  @property({ defaultValue: false }) allowCustomChoices: boolean;
  @property({
    onSet: (newValue: string, target: DropdownListModel) => {
      target.updateCustomItemValue();
    }
  }) customValue: string;

  @property({ defaultValue: true }) searchEnabled: boolean;
  @property() choicesLazyLoadEnabled: boolean;
  @property({
    defaultValue: "",
    onSet: (_, target: DropdownListModel) => {
      target.onSetFilterString();
    }
  }) filterString: string;

  @property({
    defaultValue: "",
    onSet: (newValue, target: DropdownListModel) => {
      target.question.inputHasValue = !!newValue;
    }
  }) inputString: string;

  @property({}) showInputFieldComponent: boolean;
  @property() ariaActivedescendant: string;
  @property() ariaExpanded : "true" | "false";
  private isListFocusedByKeyboard: boolean = false;

  private applyInputString(item: ItemValue) {
    const hasHtml = item?.locText.hasHtml;
    if (hasHtml || this.question.inputFieldComponentName) {
      this._markdownMode = true;
      this.inputString = this.cleanHtml(item?.locText.getHtmlValue());
      this.hintString = "";
    } else {
      this.inputString = item?.title;
      this.hintString = item?.title;
    }
  }

  private cleanHtml(html: string): string {
    if (!this.htmlCleanerElement) return "";
    this.htmlCleanerElement.innerHTML = html;
    return this.htmlCleanerElement.textContent;
  }

  protected fixInputCase() {
    const hintStringMiddle = this.hintStringMiddle;
    if (hintStringMiddle && this.inputString != hintStringMiddle)this.inputString = hintStringMiddle;
  }

  protected applyHintString() {
    const item: ItemValue = this.listModel.focusedItem || this.question.selectedItem;
    const hasHtml = item?.locText.hasHtml;
    if (hasHtml || this.question.inputFieldComponentName) {
      this._markdownMode = true;
      this.hintString = "";
    } else if (item === this.customItemValue) {
      this.hintString = "";
    } else {
      this.hintString = item?.title;
    }
  }

  public get inputStringRendered() {
    return this.renderState.inputStringRendered;
  }

  public set inputStringRendered(val: string) {
    this.isListFocusedByKeyboard = !!val;
    this.inputString = val;
    this.filterString = val;

    if (!this.choicesLazyLoadEnabled) {
      this.processCustomValue();
    }
    if (!val || !this.searchEnabled || this.listModel.focusedItem?.id === this.customItemValue.id) {
      this.hintString = "";
    }
  }

  @property() inputPlaceholder: string;
  public get placeholderRendered() {
    return this.renderState.placeholderRendered;
  }

  public get listElementId(): string {
    return this.renderState.listElementId;
  }

  @property({ defaultValue: "" }) hintString: string;

  public get showHintPrefix(): boolean {
    return this.renderState.showHintPrefix;
  }
  public get hintStringPrefix(): string {
    return this.renderState.hintStringPrefix;
  }
  public get showHintString(): boolean {
    return this.renderState.showHintString;
  }
  public get hintStringSuffix(): string {
    return this.renderState.hintStringSuffix;
  }
  public get hintStringMiddle(): string {
    return this.renderState.hintStringMiddle;
  }
  private questionPropertyChangedHandler = (sender: any, options: any) => {
    this.onPropertyChangedHandler(sender, options);
  };
  constructor(protected question: Question, protected onSelectionChanged?: (item: IAction, ...params: any[]) => void) {
    super();
    this.ariaExpanded = "false";
    this.htmlCleanerElement = DomDocumentHelper.createElement("div") as HTMLDivElement;
    question.onPropertyChanged.add(this.questionPropertyChangedHandler);
    this.showInputFieldComponent = this.question.showInputFieldComponent;

    this.listModel = this.createListModel();
    this.updateLoadingComponent();
    this.setChoicesLazyLoadEnabled(this.question.choicesLazyLoadEnabled);
    this.setInputPlaceholder(this.question.placeholder);
    this.updateAfterListModelCreated(this.listModel);
    this.setSearchEnabled(this.question.searchEnabled);
    this.setAllowCustomChoices(this.question.allowCustomChoices);
    this.setTextWrapEnabled(this.question.textWrapEnabled);
    this.createPopup();
    this.resetItemsSettings();
    const classes = question.cssClasses;
    this.updateCssClasses(classes.popup, classes.list);
  }

  get popupModel(): PopupModel {
    return this._popupModel;
  }

  // The captions belong to the question together with the editor buttons. A question without the dropdown plumbing
  // gets them from the model, as before.
  private getLocCaption(name: "selectCaption" | "clearCaption"): LocalizableString {
    const question: any = this.question;
    if (!!question.getDropdownLocCaption) return question.getDropdownLocCaption(name);
    return this.getLocalizableString(name) || this.createLocalizableString(name, this.question, false, true);
  }
  public get clearCaption(): string {
    return this.locClearCaption.text;
  }
  public set clearCaption(value: string) {
    this.locClearCaption.text = value;
  }
  get locClearCaption(): LocalizableString {
    return this.getLocCaption("clearCaption");
  }

  public get selectCaption(): string {
    return this.locSelectCaption.text;
  }
  public set selectCaption(value: string) {
    this.locSelectCaption.text = value;
  }
  get locSelectCaption(): LocalizableString {
    return this.getLocCaption("selectCaption");
  }

  public get inputAvailable(): boolean {
    return this.renderState.inputAvailable;
  }
  public get noTabIndex(): boolean {
    return this.renderState.noTabIndex;
  }
  public get filterReadOnly(): boolean {
    return this.renderState.filterReadOnly;
  }
  public get inputMode(): "none" | "text" {
    return this.renderState.inputMode;
  }

  public get ariaQuestionRole(): string | undefined { return this.renderState.ariaQuestionRole; }
  public get ariaQuestionRequired(): "true" | "false" | undefined { return this.renderState.ariaQuestionRequired; }
  public get ariaQuestionInvalid(): "true" | "false" | undefined { return this.renderState.ariaQuestionInvalid; }
  public get ariaQuestionErrorMessage(): string | undefined { return this.renderState.ariaQuestionErrorMessage; }
  public get ariaQuestionLabel(): string | undefined { return this.renderState.ariaQuestionLabel; }
  public get ariaQuestionLabelledby(): string | undefined { return this.renderState.ariaQuestionLabelledby; }
  public get ariaQuestionDescribedby(): string | undefined { return this.renderState.ariaQuestionDescribedby; }
  public get ariaQuestionControls(): string | undefined { return this.renderState.ariaQuestionControls; }
  public get ariaQuestionExpanded(): "true" | "false" { return this.renderState.ariaQuestionExpanded; }
  public get ariaQuestionActivedescendant(): string | undefined { return this.renderState.ariaQuestionActivedescendant; }

  public get ariaInputRole(): string { return this.renderState.ariaInputRole; }
  public get ariaInputRequired(): "true" | "false" { return this.renderState.ariaInputRequired; }
  public get ariaInputInvalid(): "true" | "false" { return this.renderState.ariaInputInvalid; }
  public get ariaInputErrorMessage(): string { return this.renderState.ariaInputErrorMessage; }
  public get ariaInputLabel(): string { return this.renderState.ariaInputLabel; }
  public get ariaInputLabelledby(): string { return this.renderState.ariaInputLabelledby; }
  public get ariaInputDescribedby(): string { return this.renderState.ariaInputDescribedby; }
  public get ariaInputControls(): string { return this.renderState.ariaInputControls; }
  public get ariaInputExpanded(): "true" | "false" { return this.renderState.ariaInputExpanded; }
  public get ariaInputActivedescendant(): string { return this.renderState.ariaInputActivedescendant; }

  public setSearchEnabled(newValue: boolean): void {
    this.listModel.setSearchEnabled(IsTouch && (newValue || this.question.allowCustomChoices));
    this.searchEnabled = newValue;
  }

  public setAllowCustomChoices(newValue: boolean): void {
    this.allowCustomChoices = newValue;
    this.listModel.forceShowFilter = this.question.choicesLazyLoadEnabled || newValue;
    if (newValue) {
      this.searchEnabled = newValue;
    }
  }

  public setLoadingComponent(newValue: string): void {
    this.listModel.loadingComponent = newValue || "sv-list-loading";
  }
  public updateLoadingComponent(): void {
    this.setLoadingComponent((this.question.survey as SurveyModel)?.dropdownLoadingComponent);
  }

  public setChoicesLazyLoadEnabled(newValue: boolean): void {
    this.choicesLazyLoadEnabled = newValue;
    this.listModel.disableSearch = newValue;
    this.listModel.isAllDataLoaded = !newValue;
    this.listModel.forceShowFilter = newValue || this.question.allowCustomChoices;
  }

  public setInputPlaceholder(newValue: string): void {
    this.inputPlaceholder = newValue;
  }

  public updateItems(): void {
    this.listModel.setItems(this.getAvailableItems());
    // Choices can change while the popup is open. Measure again with the same placement as on open:
    // flip toward the side that fits, then shrink that side so the list scrolls inside the screen.
    if (this._popupModel?.isVisible && !this.loadedPageScope.isActive) {
      this.popupRecalculatePosition(true);
    }
  }

  public onClick(event?: any): void {
    if (this.question.readOnly || this.question.isDesignMode || this.question.isPreviewStyle || this.question.isReadOnlyAttr) return;
    this._popupModel.toggleVisibility();
    this.isListFocusedByKeyboard = false;
    this.focusItemOnClickAndPopup();
    this.question.focusInputElement(false);
  }
  public chevronPointerDown(event: any): void {
    if (this._popupModel.isVisible) {
      event.preventDefault();
    }
  }

  protected onPropertyChangedHandler(sender: any, options: any) {
    if (options.name == "value") {
      this.showInputFieldComponent = this.question.showInputFieldComponent;
    }
    if (!!this.ownEditorButtons && DropdownEditorButtons.questionPropertiesToUpdate.indexOf(options.name) > -1) {
      this.ownEditorButtons.updateState();
    }
    if (options.name == "textWrapEnabled") {
      this.setTextWrapEnabled(options.newValue);
    }
  }
  protected focusItemOnClickAndPopup(): void {
    if (this._popupModel.isVisible && this.question.value) {
      if (ItemValue.getItemByValue(this.question.visibleChoices, this.question.value)) {
        this.listModel.focusedItem = this.question.selectedItem;
      }
      // MERGE(V3): keep `afterScrollToItem()`; master (V2) renamed it `afterScrollToFocusedItem()`. Keep V3 on merge.
      this.afterScrollToItem();
    }
  }
  public onClear(event?: any): void {
    this.resetKeyboardPreviewState();
    this.question.clearValueFromUI();
    this._popupModel.hide();
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  public getSelectedAction(): ItemValue {
    return this.question.selectedItem || null;
  }

  changeSelectionWithKeyboard(reverse: boolean): void {
    this.isListFocusedByKeyboard = true;
    let focusedItem = this.listModel.focusedItem;
    if (!focusedItem && this.question.selectedItem) {
      if (ItemValue.getItemByValue(this.question.visibleChoices, this.question.value)) {
        this.listModel.focusedItem = this.question.selectedItem;
      }
    } else {
      if (reverse) {
        this.listModel.focusPrevVisibleItem();
      } else {
        this.listModel.focusNextVisibleItem();
      }
    }

    this.beforeScrollToFocusedItem(focusedItem);
    this.scrollToFocusedItem();
    this.afterScrollToItem();

    this.ariaActivedescendant = this.listModel.focusedItem?.elementId;
  }

  protected beforeScrollToFocusedItem(focusedItem: ItemValue) {
    if (this.question.value && focusedItem) {
      focusedItem.selectedValue = false;
      this.listModel.focusedItem.selectedValue = !this.listModel.filterString;
      this.question.suggestedItem = this.listModel.focusedItem;
    }
  }

  protected afterScrollToItem() {
    if (this.question.value && !this.listModel.filterString && this.searchEnabled) {
      this.applyInputString(this.listModel.focusedItem || this.question.selectedItem);
    } else {
      this.applyHintString();
    }

    this.fixInputCase();
    this.ariaActivedescendant = this.listModel.focusedItem?.elementId;
  }

  private static readonly KEY_UP = 38;
  private static readonly KEY_DOWN = 40;
  private static readonly KEY_TAB = 9;
  private static readonly KEY_ENTER = 13;
  private static readonly KEY_ESCAPE = 27;
  private static readonly KEY_SPACE = 32;
  private static readonly KEY_DELETE = 46;
  private static readonly KEY_BACKSPACE = 8;

  keyHandler(event: any): void {
    const keyCode = event.keyCode;
    const char = event.which || keyCode;

    const handled = this.handleKeyEvent(keyCode, char, event);
    if (handled.stopPropagation) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  private handleKeyEvent(keyCode: number, char: number, event: any): { stopPropagation: boolean } {
    if (keyCode === DropdownListModel.KEY_UP) return this.handleArrowUp(event);
    if (keyCode === DropdownListModel.KEY_DOWN) return this.handleArrowDown();
    if (keyCode === DropdownListModel.KEY_TAB) return this.handleTab(event);
    if (keyCode === DropdownListModel.KEY_SPACE) return this.handleSpace(event);
    if (keyCode === DropdownListModel.KEY_ENTER) return this.handleEnter(event);
    if (char === DropdownListModel.KEY_DELETE || char === DropdownListModel.KEY_BACKSPACE) return this.handleDelete(event);
    if (keyCode === DropdownListModel.KEY_ESCAPE) return this.handleEscape();

    return this.handleOtherKeys(event);
  }

  private handleArrowUp(event: any): { stopPropagation: boolean } {
    if (this.popupModel.isVisible) {
      this.changeSelectionWithKeyboard(true);
      return { stopPropagation: true };
    }
    doKey2ClickUp(event, { processEsc: false, disableTabStop: this.question.isInputReadOnly });
    return { stopPropagation: true };
  }

  private handleArrowDown(): { stopPropagation: boolean } {
    this.popupModel.show();
    this.changeSelectionWithKeyboard(false);
    return { stopPropagation: true };
  }

  private handleTab(event: any): { stopPropagation: boolean } {
    this.commitSelectionOnTab(event);
    this.popupModel.hide();
    return { stopPropagation: false };
  }

  protected commitSelectionOnTab(event: any): void {
    this.handleEnter(event);
  }

  private handleSpace(event: any): { stopPropagation: boolean } {
    if (!this.popupModel.isVisible) {
      this.popupModel.show();
      this.changeSelectionWithKeyboard(false);
      return { stopPropagation: true };
    }
    if (!this.searchEnabled || !this.inputString) {
      this.listModel.selectFocusedItem();
      this.onFocus(event);
      return { stopPropagation: true };
    }
    return { stopPropagation: false };
  }

  private handleEnter(event: any): { stopPropagation: boolean } {
    if (this.popupModel.isVisible) {
      this.handleEnterWhenPopupVisible(event);
    } else {
      this.handleEnterWhenPopupHidden(event);
    }
    return { stopPropagation: true };
  }

  protected handleEnterWhenPopupHidden(event: any): void {
    (this.question.survey as SurveyModel).questionEditFinishCallback(this.question, event);
  }

  // Reads the question's inputHasValue: the keyboard hint row depends on this value, and it rerenders on question properties.
  public get isEnterClearingValue(): boolean {
    return this.searchEnabled && !this.question.inputHasValue && !this._markdownMode && !!this.question.value;
  }

  protected handleEnterWhenPopupVisible(event: any): void {
    if (this.isEnterClearingValue) {
      this._popupModel.hide();
      this.onClear(event);
    } else {
      this.listModel.selectFocusedItem();
      this.onFocus(event);
    }
  }

  private handleDelete(event: any): { stopPropagation: boolean } {
    if (!this.inputAvailable) {
      this.onClear(event);
    }
    return { stopPropagation: false };
  }

  private handleEscape(): { stopPropagation: boolean } {
    this._popupModel.hide();
    this.resetFilterString();
    this.onEscape();
    return { stopPropagation: false };
  }

  private handleOtherKeys(event: any): { stopPropagation: boolean } {
    doKey2ClickUp(event, { processEsc: false, disableTabStop: this.question.isInputReadOnly });
    return { stopPropagation: false };
  }
  protected onEscape() {
    if (this.searchEnabled)
      this.applyInputString(this.question.selectedItem);
  }

  onScroll(event: Event): void {
    const target = event.target as HTMLElement;
    if ((target.scrollHeight - (target.scrollTop + target.offsetHeight)) <= this.loadingItemHeight) {
      this.updateQuestionChoices();
    }
  }

  onBlur(event: any): void {
    if (this.checkFocusRemainsWithinComponent(event)) return;

    this.focused = false;
    if (this.popupModel.isVisible && this.popupModel.displayMode == "overlay") {
      return;
    }
    doKey2ClickBlur(event);
    if (!this.selectAvailableItem()) {
      this.resetFilterString();
    }
    this._popupModel.hide();
    // The blur goes on to the elements around the dropdown: a popup that hides as the focus leaves it
    // (PopupModel.hideOnFocusOut) listens for it there. Angular and Vue bind blur, which does not bubble.
  }
  onFocus(event: any): void {
    this.focused = true;
    this.setInputStringFromSelectedItem(this.question.selectedItem);
  }

  public setInputStringFromSelectedItem(newValue: any): void {
    if (!this.focused) return;
    if (this.searchEnabled && !!newValue) {
      this.applyInputString(newValue);
    }
  }

  public dispose(): void {
    super.dispose();
    this.question && this.question.onPropertyChanged.remove(this.questionPropertyChangedHandler);
    this.questionPropertyChangedHandler = undefined;
    if (!!this.ownEditorButtons) {
      this.ownEditorButtons.dispose();
      this.ownEditorButtons = undefined;
    }
    if (!!this.listModel) {
      this.listModel.dispose();
    }
    if (!!this.popupModel) {
      this.popupModel.dispose();
    }
    this.htmlCleanerElement = undefined;
  }

  scrollToFocusedItem(): void {
    this.listModel.scrollToFocusedItem();
  }
}
