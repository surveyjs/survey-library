import { ISurveyImpl } from "./base-interfaces";
import { DragDropRankingChoices } from "./dragdrop/ranking-choices";
import { DragDropRankingSelectToRank } from "./dragdrop/ranking-select-to-rank";
import { ItemValue } from "./itemvalue";
import { Serializer } from "./jsonobject";
import { property, propertyArray } from "./decorators";
import { QuestionFactory } from "./questionfactory";
import { QuestionCheckboxModel } from "./question_checkbox";
import { keyboardHint, advanceKeyboardHints, IKeyboardHintData } from "./keyboard-hints";
import { toCssClasses } from "./utils/cssClassBuilder";
import { IsMobile } from "./utils/devices";
import { Helpers } from "./helpers";
import { settings } from "../src/settings";
import { AnimationGroup, IAnimationGroupConsumer } from "./utils/animation";
import { DragOrClickHelper } from "./utils/dragOrClickHelper";
import { classesToSelector } from "./utils/dom-utils";
import { Action, IAction } from "./actions/action";
import { createDropdownActionModel } from "./actions/dropdown-action";
import { ComputedUpdater } from "./base";
import { ListModel } from "./list";

/**
 * A class that describes the Ranking question type.
 *
 * [View Demo](https://surveyjs.io/form-library/examples/questiontype-ranking/ (linkStyle))
 */
export class QuestionRankingModel extends QuestionCheckboxModel {
  private domNode: HTMLElement = null;
  private dragOrClickHelper: DragOrClickHelper;

  constructor(name: string) {
    super(name);
    this.dragOrClickHelper = new DragOrClickHelper(this.startDrag);
  }
  protected onPropertyValueChanged(name: string, oldValue: any, newValue: any): void {
    super.onPropertyValueChanged(name, oldValue, newValue);
    if (name === "selectToRankEnabled") {
      this.clearValue(true);
      this.setDragDropRankingChoices();
      this.updateRankingChoicesSync();
      // The content css depends on selectToRankEnabled (container queries stack the areas in a narrow question)
      this.updateElementCss();
    }
  }
  public getType(): string {
    return "ranking";
  }
  protected getKeyboardHintsCore(): IKeyboardHintData[] {
    const hints = [
      keyboardHint(this, "keyboardHintNextItemText", ["tab"]),
      keyboardHint(this, "keyboardHintMoveText", ["arrowsVertical"])
    ];
    // Rank dropdown: Enter on an item opens its rank list (instead of advancing)
    if (this.rankDropdownEnabled) {
      hints.push(keyboardHint(this, "keyboardHintOpenText", ["enter"]));
    }
    if (this.selectToRankEnabled) {
      hints.push(keyboardHint(this, "keyboardHintToggleText", ["space"]));
    }
    return this.rankDropdownEnabled ? hints : hints.concat(advanceKeyboardHints(this));
  }
  protected getViewDisplayText(): string {
    const value = this.value;
    if (!Array.isArray(value) || value.length === 0) return "";
    return value.map((val: any, index: number) => {
      const item = this.getItemByValue(val);
      const text = item ? item.text : "" + val;
      return (index + 1) + ". " + text;
    }).join("\n");
  }
  public supportsChoiceKeyboardSelection(): boolean {
    return false;
  }
  supportElementsInChoice(): boolean { return false; }
  public getItemTabIndex(item: ItemValue) {
    if (this.isDesignMode || item.disabled) return undefined;
    return 0;
  }
  protected supportContainerQueries() {
    return this.selectToRankEnabled;
  }
  public get rootClass(): string {
    return toCssClasses(
      this.cssClasses.root,
      this.isMobileMode() && this.cssClasses.rootMobileMod,
      this.isDisabledStyle && this.cssClasses.rootDisabled,
      this.isReadOnlyStyle && this.cssClasses.rootReadOnly,
      this.isPreviewStyle && this.cssClasses.rootPreview,
      !!this.isDesignMode && this.cssClasses.rootDesignMode,
      this.hasCssError() && this.cssClasses.itemOnError,
      settings.rankingDragHandleArea === "icon" && this.cssClasses.rootDragHandleAreaIcon,
      this.rankDropdownEnabled && this.cssClasses.rootRankDropdownMod,
      this.selectToRankEnabled && this.cssClasses.rootSelectToRankMod,
      this.isEmpty() && this.cssClasses.rootSelectToRankEmptyValueMod,
      this.selectToRankEnabled && this.renderedSelectToRankAreasLayout === "horizontal" && this.cssClasses.rootSelectToRankAlignHorizontal,
      this.selectToRankEnabled && this.renderedSelectToRankAreasLayout === "vertical" && this.cssClasses.rootSelectToRankAlignVertical,
      this.selectToRankEnabled && this.renderedSelectToRankAreasLayout === "horizontal" && this.selectToRankSwapAreas && this.cssClasses.rootSelectToRankSwapAreas
    );
  }
  protected isItemSelectedCore(item: ItemValue): boolean {
    if (this.selectToRankEnabled) {
      return super.isItemSelectedCore(item);
    }
    return true;
  }
  protected getItemClassCore(item: ItemValue, options: any): string {
    const isEditable = !this.isReadOnly && !this.isDesignMode;
    return toCssClasses(
      super.getItemClassCore(item, options),
      isEditable && !item.isEnabled && this.cssClasses.itemDisabled,
      // Not cssClasses.itemHover: the base class adds it to the items of a read-only question as well
      isEditable && item.isEnabled && this.cssClasses.itemAllowHover,
      this.currentDropTarget === item && this.cssClasses.itemGhostMod
    );
  }

  public getContainerClasses(containerType?: string) {
    let isEmpty = false;
    const isToContainer = containerType === "to";
    const isFromContainer = containerType === "from";

    if (isToContainer) {
      isEmpty = this.renderedRankingChoices.length === 0;
    } else if (isFromContainer) {
      isEmpty = this.renderedUnRankingChoices.length === 0;
    }

    return toCssClasses(
      this.cssClasses.container,
      isToContainer && this.cssClasses.containerToMode,
      isFromContainer && this.cssClasses.containerFromMode,
      isEmpty && this.cssClasses.containerEmptyMode
    );
  }

  public getItemIndexClasses(item: ItemValue, unrankedItem?: boolean) {
    let noNumber;

    if (this.selectToRankEnabled) {
      // In rank dropdown mode the unranked area always shows the "+" button, also while an item animates out of it
      noNumber = this.unRankingChoices.indexOf(item) !== -1 || (!!unrankedItem && !!this.rankDropdownEnabled);
    } else {
      noNumber = this.isEmpty();
    }

    return toCssClasses(this.cssClasses.itemIndex, noNumber && this.cssClasses.itemIndexEmptyMode);
  }

  public getNumberByIndex(index: number): string {
    return this.isEmpty() ? "" : index + 1 + "";
  }

  private updateRankingChoicesSync() {
    this.runWithoutAnimations(() => this.updateRankingChoices());
  }

  public setSurveyImpl(value: ISurveyImpl, isLight?: boolean) {
    super.setSurveyImpl(value, isLight);
    this.setDragDropRankingChoices();
    this.updateRankingChoicesSync();
  }
  public isAnswerCorrect(): boolean {
    return Helpers.isArraysEqual(this.value, this.correctAnswer, false, undefined, undefined, this.getSurveyRuntimeSettings());
  }
  get requireStrictCompare(): boolean { return true; }
  onSurveyValueChanged(newValue: any) {
    super.onSurveyValueChanged(newValue);
    if (this.isLoadingFromJson) return;
    this.syncValueWithVisibleChoices();
    this.updateRankingChoices();
  }
  onSurveyLoad(): void {
    this.runWithoutAnimations(() => {
      super.onSurveyLoad();
      this.syncDefaultValueWithVisibleChoices();
      this.syncValueWithVisibleChoices();
      this.updateRankingChoices();
    });
  }
  // onSurveyLoad syncs the value and defaultValue with the visible choices (Bug#7919), so they are built at load
  protected get canDeferVisibleChoicesOnLoad(): boolean {
    return false;
  }

  protected onVisibleChoicesChanged = (): void => {
    super.onVisibleChoicesChanged();
    this.disposeUnusedRankDropdownActions();

    if (this.carryForwardStartUnranked && !this.isValueSetByUser && !this.selectToRankEnabled && !this.defaultValue) {
      this.runDeletingEmptyValues((): void => { this.value = []; });
    }

    // ranking question with only one choice doesn't make sense
    if (this.visibleChoices.length === 1 && !this.selectToRankEnabled) {
      this.value = [];
      this.value.push(this.visibleChoices[0].value);
      this.updateRankingChoices();
      return;
    }

    if (this.isEmpty()) {
      this.updateRankingChoices();
      return;
    }

    if (this.selectToRankEnabled) {
      this.updateRankingChoices();
      return;
    }

    this.syncDefaultValueWithVisibleChoices();
    this.syncValueWithVisibleChoices();
    this.updateRankingChoices();
  };

  public randomSeedChanged(): void {
    super.randomSeedChanged();
    if (this.choicesOrder.toLowerCase() === "random") {
      this.updateRankingChoices();
    }
  }

  updateValueFromSurvey(newValue: any, clearData: boolean): void {
    this.completeStoredValueInPlace(newValue);
    super.updateValueFromSurvey(newValue, clearData);
    if (newValue)this.isValueSetByUser = true;
  }
  // A partial order (question.value, defaultValue) is completed before it reaches the survey,
  // so the survey gets one write with the completed order (#11672)
  protected setNewValue(newValue: any): void {
    super.setNewValue(this.getCompletedRankedValue(newValue));
  }
  private getCompletedRankedValue(value: any): any {
    if (this.selectToRankEnabled || this.isLoadingFromJson || !Array.isArray(value) || value.length === 0) return value;
    const res = this.getRankedValueByVisibleChoices(value);
    return this.isSameOrder(res, value) ? value : res;
  }
  private isSameOrder(x: Array<any>, y: Array<any>): boolean {
    return Array.isArray(x) && Array.isArray(y) && x.length === y.length && x.every((item, index) => item === y[index]);
  }
  // survey.setValue stores the array it passes to updateValueFromSurvey and reports the same array in onValueChanged:
  // completing a partial order in place makes the completed order the stored and reported one, with no second
  // write (#11672). Other callers (survey.data, mergeData) pass a copy: the copy is restored and
  // onSurveyValueChanged writes the completed order to the data as before. A question in a panel or a row
  // keeps that behavior too: its container holds its own copy of the survey value.
  private completeStoredValueInPlace(value: any): void {
    if (!this.survey || <any>this.data !== this.survey) return;
    const res = this.getCompletedRankedValue(value);
    if (res === value) return;
    const original = value.slice();
    value.splice(0, value.length, ...res);
    if (!this.isSameOrder(this.data.getValue(this.getValueName()), res)) {
      value.splice(0, value.length, ...original);
    }
  }

  public localeChanged = (): void => {
    super.localeChanged();
    this.updateRankingChoicesSync();
  };

  private getRankedValueByVisibleChoices(value: Array<any>): Array<any> {
    const res: Array<any> = [];
    const filteredVisibleChoices = this.visibleChoices.filter((choice) => this.isItemInList(choice));
    (Array.isArray(value) ? value : []).forEach((valueItem) => {
      if (!!ItemValue.getItemByValue(filteredVisibleChoices, valueItem) && res.indexOf(valueItem) < 0) {
        res.push(valueItem);
      }
    });
    filteredVisibleChoices.forEach((choice) => {
      if (res.indexOf(choice.value) < 0) {
        res.push(choice.value);
      }
    });
    return res;
  }

  private syncValueWithVisibleChoices(): void {
    if (this.selectToRankEnabled || this.isEmpty()) return;
    const newValue = this.getRankedValueByVisibleChoices(this.value);
    if (!this.isEqualToValue(newValue)) {
      this.value = newValue;
    }
  }

  // the defaultValue should contain all choices as the question value does, otherwise a user sees a part of choices in the designer
  private syncDefaultValueWithVisibleChoices(): void {
    if (!this.isDesignMode || this.isLoadingFromJson || this.selectToRankEnabled) return;
    const defaultValue = this.defaultValue;
    if (!Array.isArray(defaultValue) || defaultValue.length === 0) return;
    const newValue = this.getRankedValueByVisibleChoices(defaultValue);
    if (!this.isTwoValueEquals(defaultValue, newValue)) {
      this.defaultValue = newValue;
    }
  }

  private getChoicesAnimationOptions(isRankingChoices: boolean): IAnimationGroupConsumer<ItemValue> {
    return {
      getKey(item: ItemValue) {
        return item.value;
      },
      getRerenderEvent: () => {
        return this.onElementRerendered;
      },
      isAnimationEnabled: () => this.animationAllowed && !this.isDesignMode && this.isVisible && !!this.domNode,
      getReorderOptions: (item: ItemValue, movedForward: boolean) => {
        let cssClass = "";
        if (item !== this.currentDropTarget) {
          cssClass = movedForward ? "sv-dragdrop-movedown" : "sv-dragdrop-moveup";
        }
        return { cssClass };
      },
      getLeaveOptions: (item: ItemValue) => {
        const choices = isRankingChoices ? this.renderedRankingChoices : this.renderedUnRankingChoices;
        if (this.renderedSelectToRankAreasLayout == "vertical" && choices.length == 1 && choices.indexOf(item) >= 0) {
          return { cssClass: "sv-ranking-item--animate-item-removing-empty" };
        }
        return { cssClass: "sv-ranking-item--animate-item-removing", onBeforeRunAnimation: (el) => {
          el.style.setProperty("--animation-height", el.offsetHeight + "px");
        } };
      },
      getEnterOptions: (item: ItemValue) => {
        const choices = isRankingChoices ? this.renderedRankingChoices : this.renderedUnRankingChoices;
        if (this.renderedSelectToRankAreasLayout == "vertical" && choices.length == 1 && choices.indexOf(item) >= 0) {
          return { cssClass: "sv-ranking-item--animate-item-adding-empty" };
        }
        return { cssClass: "sv-ranking-item--animate-item-adding", onBeforeRunAnimation: (el) => {
          el.style.setProperty("--animation-height", el.offsetHeight + "px");
        } };
      },
      getAnimatedElement: (item: ItemValue) => {
        const cssClasses = this.cssClasses;
        let containerSelector = "";
        if (this.selectToRankEnabled) {
          if (!isRankingChoices && cssClasses.containerFromMode) {
            containerSelector = classesToSelector(cssClasses.containerFromMode);
          } else if (isRankingChoices && cssClasses.containerToMode) {
            containerSelector = classesToSelector(cssClasses.containerToMode);
          }
        }
        const index = isRankingChoices ? this.renderedRankingChoices.indexOf(item) : this.renderedUnRankingChoices.indexOf(item);
        return this.domNode?.querySelector(`${containerSelector} [data-sv-drop-target-ranking-item='${index}']`);
      },
      allowSyncRemovalAddition: true
    };
  }

  private _rankingChoicesAnimation = new AnimationGroup(this.getChoicesAnimationOptions(true), (val) => {
    this._renderedRankingChoices = val;
  }, () => this.renderedRankingChoices);
  public get rankingChoicesAnimation(): AnimationGroup<ItemValue> {
    return this._rankingChoicesAnimation;
  }
  private _unRankingChoicesAnimation = new AnimationGroup(this.getChoicesAnimationOptions(false), (val) => {
    this._renderedUnRankingChoices = val;
  }, () => this.renderedUnRankingChoices);
  public get unRankingChoicesAnimation(): AnimationGroup<ItemValue> {
    return this._unRankingChoicesAnimation;
  }

  @propertyArray(
    {
      onSet: (val, target: QuestionRankingModel) => target.updateRenderedRankingChoices(),
      onRemove: (_: ItemValue, _i: number, target: QuestionRankingModel) => target.updateRenderedRankingChoices(),
      onPush: (_: ItemValue, _i: number, target: QuestionRankingModel) => target.updateRenderedRankingChoices(),
    }) public rankingChoices: Array<ItemValue> = [];
  @propertyArray(
    { onSet: (val, target: QuestionRankingModel) => target.updateRenderedUnRankingChoices(),
      onRemove: (_: ItemValue, _i: number, target: QuestionRankingModel) => target.updateRenderedUnRankingChoices(),
      onPush: (_: ItemValue, _i: number, target: QuestionRankingModel) => target.updateRenderedUnRankingChoices(),
    }
  ) public unRankingChoices: Array<ItemValue> = [];

  @propertyArray() private _renderedRankingChoices: Array<ItemValue> = [];
  @propertyArray() private _renderedUnRankingChoices: Array<ItemValue> = [];

  public get renderedRankingChoices(): Array<ItemValue> {
    return this._renderedRankingChoices;
  }

  public set renderedRankingChoices(val: Array<ItemValue>) {
    this.rankingChoicesAnimation.sync(val);
  }
  public get renderedUnRankingChoices(): Array<ItemValue> {
    return this._renderedUnRankingChoices;
  }
  public set renderedUnRankingChoices(val: Array<ItemValue>) {
    this.unRankingChoicesAnimation.sync(val);
  }

  private updateRenderedRankingChoices() {
    this.renderedRankingChoices = this.rankingChoices;
  }

  private updateRenderedUnRankingChoices() {
    this.renderedUnRankingChoices = this.unRankingChoices;
  }

  private updateRankingChoices(forceUpdate = false): ItemValue[] {
    if (this.selectToRankEnabled) {
      this.updateRankingChoicesSelectToRankMode(forceUpdate);
      return;
    }

    const newRankingChoices: ItemValue[] = [];

    // ranking question with only one choice doesn't make sense
    // if (this.visibleChoices.length === 1) {
    //   this.setPropertyValue("rankingChoices", newRankingChoices);
    //   return;
    // }

    if (forceUpdate)this.rankingChoices = [];

    if (this.isEmpty()) {
      this.rankingChoices = this.visibleChoices;
      return;
    }

    this.value.forEach((valueItem: string) => {
      this.visibleChoices.forEach((choice) => {
        if (choice.value === valueItem) newRankingChoices.push(choice);
      });
    });
    this.visibleChoices.forEach((choice) => {
      if (newRankingChoices.indexOf(choice) < 0) {
        newRankingChoices.push(choice);
      }
    });
    this.rankingChoices = newRankingChoices;
  }
  public updateUnRankingChoices(newRankingChoices: Array<ItemValue>) {
    const unRankingChoices: ItemValue[] = [];
    this.visibleChoices.forEach((choice) => {
      unRankingChoices.push(choice);
    });
    newRankingChoices.forEach((rankingChoice: ItemValue) => {
      unRankingChoices.forEach((choice, index) => {
        if (choice.value === rankingChoice.value) unRankingChoices.splice(index, 1);
      });
    });
    this.unRankingChoices = unRankingChoices;
  }
  private updateRankingChoicesSelectToRankMode(forceUpdate:boolean) {
    const newRankingChoices: ItemValue[] = [];
    if (!this.isEmpty()) {
      this.value.forEach((valueItem: string) => {
        this.visibleChoices.forEach((choice) => {
          if (choice.value === valueItem) newRankingChoices.push(choice);
        });
      });
    }
    this.updateUnRankingChoices(newRankingChoices);
    this.rankingChoices = newRankingChoices;
  }

  public dragDropRankingChoices: DragDropRankingChoices;
  @property({ defaultValue: null }) currentDropTarget: ItemValue;

  endLoadingFromJson(): void {
    super.endLoadingFromJson();

    this.setDragDropRankingChoices();
  }

  private setDragDropRankingChoices() {
    this.dragDropRankingChoices = this.createDragDropRankingChoices();
  }
  protected createDragDropRankingChoices() {
    if (this.selectToRankEnabled)
      return new DragDropRankingSelectToRank(this.survey, null, this.longTap);
    return new DragDropRankingChoices(this.survey, null, this.longTap);
  }

  private draggedChoiceValue: any;
  private draggedTargetNode: HTMLElement;
  public handlePointerDown = (
    event: PointerEvent,
    choice: ItemValue,
    node: HTMLElement
  ): void => {
    const target: HTMLElement = <HTMLElement>event.target;

    if (this.isRankDropdownNode(target)) return;
    if (!this.isDragStartNodeValid(target)) return;

    if (
      this.isAllowStartDrag(target, choice)
    ) {
      this.draggedChoiceValue = choice.value;
      this.draggedTargetNode = node;
      this.dragOrClickHelper.onPointerDown(event);
    }
  };

  public startDrag = (event: PointerEvent): void => {
    const choice = ItemValue.getItemByValue(this.visibleChoices, this.draggedChoiceValue);
    this.dragDropRankingChoices.startDrag(event, choice, this, this.draggedTargetNode);
  };

  public handlePointerUp = (
    event: PointerEvent,
    choice: ItemValue,
    node: HTMLElement
  ): void => {
    if (!this.selectToRankEnabled) return;

    const target: HTMLElement = <HTMLElement>event.target;
    // A click on the rank dropdown opens it; it must not unrank the item
    if (this.isRankDropdownNode(target)) return;

    if (
      this.isAllowStartDrag(target, choice)
    ) {
      this.handleKeydownSelectToRank(<any>event, choice, " ", false);
    }
  };

  private isDragStartNodeValid(target: HTMLElement): boolean {
    if (settings.rankingDragHandleArea === "icon") {
      return target.classList.contains(this.cssClasses.itemIconHoverMod);
    }

    return true;
  }

  private isAllowStartDrag(target: HTMLElement, choice: ItemValue) {
    return !this.isReadOnly &&
           !this.isDesignMode &&
           this.canStartDragDueMaxSelectedChoices(target) &&
           this.canStartDragDueItemEnabled(choice);
  }

  private canStartDragDueMaxSelectedChoices(target: HTMLElement):boolean {
    if (!this.selectToRankEnabled) return true;

    let fromContainer: HTMLElement = target.closest("[data-ranking='from-container']");
    if (fromContainer) {
      return this.checkMaxSelectedChoicesUnreached();
    }
    return true;
  }

  private canStartDragDueItemEnabled(item: ItemValue): boolean {
    return item.enabled;
  }

  public checkMaxSelectedChoicesUnreached() {
    if (this.maxSelectedChoices < 1) return true;
    var val = this.value;
    var len = !Array.isArray(val) ? 0 : val.length;
    return len < this.maxSelectedChoices;
  }

  //cross framework initialization
  public afterRenderQuestionElement(el: HTMLElement): void {
    this.domNode = el;
    super.afterRenderQuestionElement(el);
  }
  //cross framework destroy
  public beforeDestroyQuestionElement(el: HTMLElement): void {
    this.domNode = undefined;
    super.beforeDestroyQuestionElement(el);
  }

  public handleKeydown = (event: KeyboardEvent, choice: ItemValue): void => {
    if (this.isReadOnlyAttr) return;
    if (this.isRankDropdownNode(<HTMLElement>event.target)) return;
    if ((event.key === "Enter" || event.keyCode === 13) && this.isRankDropdownVisible(choice)) {
      if (!this.isDesignMode) {
        this.openRankDropdown(choice);
        event.preventDefault();
      }
      return;
    }
    if (event.key === "Enter" || event.keyCode === 13) {
      if (this.canCommitAutoAdvanceOnEnter(event)) {
        this.commitAutoAdvance(event);
      }
      return;
    }
    if (!this.isDesignMode) {
      const key: any = event.key;
      const index = this.rankingChoices.indexOf(choice);

      if (this.selectToRankEnabled) {
        this.handleKeydownSelectToRank(event, choice);
        return;
      }
      if ((key === "ArrowUp" && index) || (key === "ArrowDown" && index !== this.rankingChoices.length - 1)) {
        const toIndex = key == "ArrowUp" ? index - 1 : index + 1;
        this.dragDropRankingChoices.reorderRankedItem(this, index, toIndex);
        this.setValueAfterKeydown(toIndex, "", true, event);
      }
    }
  };

  protected supportSelectAll(): boolean { return false; }
  public supportOther(): boolean { return false; }
  public supportNone(): boolean { return false; }
  public supportRefuse(): boolean { return false; }
  public supportDontKnow(): boolean { return false; }

  public handleKeydownSelectToRank(event: KeyboardEvent, movedElement: ItemValue, hardKey?:string, isNeedFocus: boolean = true): void {
    if (this.isDesignMode) return;

    let key: any = event.key;
    if (hardKey) key = hardKey;
    if (key !== " " && key !== "ArrowUp" && key !== "ArrowDown") return;

    const dnd:any = this.dragDropRankingChoices; //????
    const rankingChoices = this.rankingChoices;
    const isMovedElementRanked = rankingChoices.indexOf(movedElement) !== -1;
    const choices = isMovedElementRanked ? rankingChoices : this.unRankingChoices;
    const fromIndex = choices.indexOf(movedElement);
    if (fromIndex < 0) return;
    let toIndex;

    if (key === " " && !isMovedElementRanked) {
      if (!this.checkMaxSelectedChoicesUnreached() || !this.canStartDragDueItemEnabled(movedElement)) return;
      toIndex = this.value.length;
      dnd.selectToRank(this, fromIndex, toIndex);
      this.setValueAfterKeydown(toIndex, "to-container", isNeedFocus, event);
      return;
    }
    if (!isMovedElementRanked) return;
    if (key === " ") {
      dnd.unselectFromRank(this, fromIndex);
      toIndex = this.unRankingChoices.indexOf(movedElement); //'this.' leads to actual array after the 'unselectFromRank' method
      this.setValueAfterKeydown(toIndex, "from-container", isNeedFocus, event);
      return;
    }
    const delta = key === "ArrowUp" ? -1 : (key === "ArrowDown" ? 1 : 0);
    if (delta === 0) return;
    toIndex = fromIndex + delta;
    if (toIndex < 0 || toIndex >= rankingChoices.length) return;
    dnd.reorderRankedItem(this, fromIndex, toIndex);
    this.setValueAfterKeydown(toIndex, "to-container", isNeedFocus, event);
  }

  private setValueAfterKeydown(index: number, container: string, isNeedFocus: boolean = true, event: KeyboardEvent) {
    this.setValue();

    if (isNeedFocus) {
      setTimeout(() => {
        this.focusItem(index, container);
      }, 1);
    }
    event && event.preventDefault();
  }

  private focusItem = (index: number, container?: string) => {
    if (!this.domNode) return;
    if (this.selectToRankEnabled && container) {
      const containerSelector = "[data-ranking='" + container + "']";
      const itemsNodes: any = this.domNode.querySelectorAll(
        containerSelector + " " + "." + this.cssClasses.item
      );
      itemsNodes[index].focus();
    } else {
      const itemsNodes: any = this.domNode.querySelectorAll(
        "." + this.cssClasses.item
      );
      itemsNodes[index].focus();
    }
  };

  public isValueSetByUser = false;
  public setValue = (): void => {
    const value: string[] = [];
    this.rankingChoices.forEach((choice: ItemValue) => {
      value.push(choice.value);
    });
    this.value = value;
    this.isValueSetByUser = true;
  };
  public getIconHoverCss(): string {
    return toCssClasses(this.cssClasses.itemIcon, this.cssClasses.itemIconHoverMod);
  }

  public getIconFocusCss(): string {
    return toCssClasses(this.cssClasses.itemIcon, this.cssClasses.itemIconFocusMod);
  }

  /**
   * Specifies whether to use a long tap (press and hold) gesture to start dragging.
   *
   * Default value: `true`
   *
   * Disable this property if you want to start dragging when users perform a scroll gesture.
  */
  @property() longTap: boolean;
  /**
   * Specifies whether respondents can choose a rank from a drop-down list.
   *
   * Default value: `false`
   *
   * Selecting a rank moves the choice to that position and shifts the choices in between by one position.
   *
   * When [`selectToRankEnabled`](#selectToRankEnabled) is `true`, only choices in the ranked area have a drop-down list.
   */
  @property({ defaultValue: false }) rankDropdownEnabled: boolean;

  // Renderers pass unrankedItem for the area the item is drawn in. While an item animates out of an area,
  // its copy there keeps that area's look: the "+" in the unranked area, the dropdown in the ranked one
  public isRankDropdownVisible(item: ItemValue, unrankedItem?: boolean): boolean {
    if (!this.rankDropdownEnabled) return false;
    if (unrankedItem !== undefined) return !unrankedItem;
    return this.rankingChoices.indexOf(item) > -1;
  }
  // The rank dropdown action's ComputedUpdaters collect their dependencies only on the first run,
  // so these methods read every property they depend on, without short-circuiting
  public isRankDropdownDisabled(item: ItemValue): boolean {
    const isReadOnly = this.isReadOnlyOrDesignMode();
    const isEnabled = item.enabled;
    return isReadOnly || !isEnabled;
  }
  private isReadOnlyOrDesignMode(): boolean {
    const isReadOnly = this.isReadOnly;
    const isDesignMode = !!this.isDesignMode;
    return isReadOnly || isDesignMode;
  }
  private getRankDropdownValue(item: ItemValue): string {
    const index = this.rankingChoices.indexOf(item);
    if (this.isEmpty()) return "";
    return index > -1 ? index + 1 + "" : "";
  }
  private getRankDropdownAriaLabel(item: ItemValue): string {
    return this.getLocalizationFormatString("rankDropdownAriaLabel", item.text);
  }
  public setItemRank(item: ItemValue, rank: number | string): void {
    if (this.isRankDropdownDisabled(item)) return;
    const fromIndex = this.rankingChoices.indexOf(item);
    const toIndex = Number(rank) - 1;
    if (fromIndex < 0 || isNaN(toIndex) || toIndex < 0 || toIndex >= this.rankingChoices.length) return;
    this.dragDropRankingChoices.reorderRankedItem(this, fromIndex, toIndex);
    this.setValue();
  }
  // The rank dropdown is rendered as a dropdown action (a tertiary x-small button that opens the SurveyJS list popup).
  // One action per item, created on first render and reused; its title follows the item's rank.
  private rankDropdownActions: Map<ItemValue, Action> = new Map();
  public getRankDropdownAction(item: ItemValue): Action {
    let action = this.rankDropdownActions.get(item);
    if (!action) {
      action = this.createRankDropdownAction(item);
      this.rankDropdownActions.set(item, action);
    }
    return action;
  }
  private createRankDropdownAction(item: ItemValue): Action {
    let lastTitle = "\u2013";
    const getTitle = (): string => {
      const value = this.getRankDropdownValue(item);
      const index = this.rankingChoices.indexOf(item);
      const isSelectToRank = this.selectToRankEnabled;
      // An item animating out of the ranked area keeps the rank it had
      if (index < 0) return lastTitle;
      // In selectToRank mode every ranked item has a rank, also while the value is being cleared
      lastTitle = isSelectToRank ? index + 1 + "" : (value || "\u2013");
      return lastTitle;
    };
    const action = createDropdownActionModel({
      id: this.getItemId(item) + "_rank",
      title: <any>new ComputedUpdater(getTitle),
      showTitle: true,
      // The item is the tab stop (arrows move it, Enter opens this list), so the button is not
      disableTabStop: true,
      // The chevron is the action's icon, placed after the rank by CSS (as in the pager and the sort bar)
      iconName: "icon-chevrondown-16x16",
      iconSize: "auto",
      appearance: { style: "neutral", mode: "tertiary", size: "x-small", showBorder: true },
      // Read-only (and design mode) is its own look; a disabled item keeps the action's disabled state
      innerCss: <any>new ComputedUpdater(() => toCssClasses(
        this.cssClasses.itemRankDropdownControl,
        this.isReadOnlyOrDesignMode() && this.cssClasses.itemRankDropdownControlReadOnly
      )),
      enabled: <any>new ComputedUpdater(() => !this.isRankDropdownDisabled(item)),
      ariaLabel: <any>new ComputedUpdater(() => this.getRankDropdownAriaLabel(item)),
      // The list is filled when it opens, so it always matches the current number of ranked items
      action: (): void => {
        this.isRankDropdownOpenedFromKeyboard = false;
        this.updateRankDropdownList(action, item);
      },
    }, {
      items: [],
      allowSelection: true,
      // Opens right under the button, centered on it
      verticalPosition: "bottom",
      horizontalPosition: "center",
      onSelectionChanged: (listItem: IAction): void => {
        this.setItemRank(item, listItem.id);
        // The dropdown has written the picked title onto the button; restore the rank-based title
        action.title = getTitle();
        // Opened from the keyboard: the focus goes back to the item at its new place, to go on with the keyboard
        if (this.isRankDropdownOpenedFromKeyboard) {
          this.isRankDropdownOpenedFromKeyboard = false;
          const index = this.rankingChoices.indexOf(item);
          setTimeout(() => { this.focusItem(index, this.selectToRankEnabled ? "to-container" : undefined); }, 1);
        }
      },
    }, this);
    return action;
  }
  public openRankDropdown(item: ItemValue): void {
    if (!this.isRankDropdownVisible(item) || this.isRankDropdownDisabled(item)) return;
    const action = this.getRankDropdownAction(item);
    // Not a user (mouse) action: the popup takes focus, so the list is used with the keyboard
    action.action(action, false);
    this.isRankDropdownOpenedFromKeyboard = true;
  }
  private isRankDropdownOpenedFromKeyboard: boolean = false;
  private updateRankDropdownList(action: Action, item: ItemValue): void {
    const list = <ListModel>action.popupModel.contentComponentData.model;
    const items: Array<IAction> = this.rankingChoices.map((_, index) => <IAction>{ id: index + 1 + "", title: index + 1 + "" });
    list.setItems(items);
    const value = this.getRankDropdownValue(item);
    list.selectedItem = items.filter(i => i.id === value)[0];
    // Opened from the keyboard, the list puts the focus on the current rank (as the dropdown question does)
    action.popupModel.focusFirstInputSelector = list.selectedItem ? classesToSelector(list.cssClasses.itemSelected) : "";
  }
  private disposeRankDropdownActions(): void {
    this.rankDropdownActions.forEach(action => action.dispose());
    this.rankDropdownActions.clear();
  }
  // Actions of choices that were removed or replaced are not rendered anymore
  private disposeUnusedRankDropdownActions(): void {
    this.rankDropdownActions.forEach((action, item) => {
      if ((<Array<ItemValue>>this.visibleChoices).indexOf(item) > -1) return;
      action.dispose();
      this.rankDropdownActions.delete(item);
    });
  }
  public dispose(): void {
    this.disposeRankDropdownActions();
    super.dispose();
  }
  private isRankDropdownNode(target: HTMLElement): boolean {
    return !!this.rankDropdownEnabled && !!target?.closest && !!target.closest(classesToSelector(this.cssClasses.itemRankDropdown));
  }

  protected getDefaultItemComponent(): string {
    return "sv-ranking-item";
  }

  /**
   * Specifies whether users can select choices they want to rank.
   *
   * When you enable this property, the Ranking question displays two areas for ranked and unranked choices. To order choices, users should first drag them from the unranked to the ranked area. Use this mode if you want to let users order only the choices they select.
   *
   * Default value: `false`
   *
   * [View Demo](https://surveyjs.io/form-library/examples/select-items-to-rank/ (linkStyle))
   * @see selectToRankAreasLayout
  */
  @property({ defaultValue: false }) selectToRankEnabled: boolean;

  @property({ defaultValue: false }) selectToRankSwapAreas: boolean;

  @property({ defaultValue: true }) carryForwardStartUnranked: boolean;

  /**
   * Specifies the layout of the ranked and unranked areas. Applies when [`selectToRankEnabled`](https://surveyjs.io/form-library/documentation/api-reference/ranking-question-model#selectToRankEnabled) is `true`.
   *
   * Possible values:
   *
   * - `"horizontal"` (default) - The ranked and unranked areas are positioned next to each other. Users drag and drop choices between them in the horizontal direction.
   * - `"vertical"`- The ranked area is positioned above the unranked area. Users drag and drop choices between them in the vertical direction.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/select-items-to-rank/ (linkStyle))
   * @see selectToRankAreasLayout
  */
  @property() selectToRankAreasLayout: string;

  public get renderedSelectToRankAreasLayout(): string {
    if (this.isMobileMode()) return "vertical";
    return this.selectToRankAreasLayout;
  }

  public isMobileMode(): boolean {
    return IsMobile;
  }

  /**
   * A placeholder displayed in the area for ranked choices. Applies when [`selectToRankEnabled`](https://surveyjs.io/form-library/documentation/api-reference/ranking-question-model#selectToRankEnabled) is `true`.
   */
  @property({ localizable: { defaultStr: true, markdown: true } }) selectToRankEmptyRankedAreaText: string;
  /**
   * A placeholder displayed in the area for unranked choices. Applies when [`selectToRankEnabled`](https://surveyjs.io/form-library/documentation/api-reference/ranking-question-model#selectToRankEnabled) is `true`.
   */
  @property({ localizable: { defaultStr: true, markdown: true } }) selectToRankEmptyUnrankedAreaText: string;
  public get useFullItemSizeForShortcut(): boolean {
    return this.getPropertyValue("useFullItemSizeForShortcut");
  }
  public set useFullItemSizeForShortcut(val: boolean) {
    this.setPropertyValue("useFullItemSizeForShortcut", val);
  }

  public get dragDropSvgIcon(): string {
    return this.cssClasses.dragDropSvgIconId || "#icon-drag-24x24";
  }
  public get arrowsSvgIcon(): string {
    return this.cssClasses.arrowsSvgIconId || "#icon-reorder-24x24";
  }
  public get dotSvgIcon(): string {
    return this.cssClasses.dotSvgIconId || "#icon-rankingdot-16x16";
  }
  public get plusSvgIcon(): string {
    return this.cssClasses.plusSvgIconId || "#icon-rankingplus-16x16";
  }
  public get emptyIndexSvgIcon(): string {
    return this.selectToRankEnabled ? this.plusSvgIcon : this.dotSvgIcon;
  }

  //a11y
  public get isNewA11yStructure(): boolean {
    return false;
  }
  public get ariaRole(): string {
    return "group";
  }
  // EO a11y
}

Serializer.addClass(
  "ranking",
  [
    { name: "showOtherItem", visible: false, isSerializable: false },
    { name: "otherText", visible: false, isSerializable: false },
    { name: "otherErrorText", visible: false, isSerializable: false },
    { name: "storeOthersAsComment", visible: false, isSerializable: false },
    { name: "showNoneItem", visible: false, isSerializable: false },
    { name: "showRefuseItem", visible: false, isSerializable: false },
    { name: "showDontKnowItem", visible: false, isSerializable: false },
    { name: "noneText", visible: false, isSerializable: false },
    { name: "showSelectAllItem", visible: false, isSerializable: false },
    { name: "selectAllText", visible: false, isSerializable: false },
    { name: "colCount:number", visible: false, isSerializable: false },
    { name: "separateSpecialChoices", visible: false, isSerializable: false },
    {
      name: "longTap",
      default: true,
      visible: false,
      isSerializable: false,
    },
    {
      name: "rankDropdownEnabled:switch",
      default: false,
    },
    {
      name: "selectToRankEnabled:switch",
      default: false,
      visible: true,
      isSerializable: true,
    },
    {
      name: "selectToRankSwapAreas:switch",
      default: false,
      visible: false,
      isSerializable: true,
      dependsOn: "selectToRankEnabled",
    },
    {
      name: "selectToRankAreasLayout",
      default: "horizontal",
      choices: ["horizontal", "vertical"],
      dependsOn: "selectToRankEnabled",
      visibleIf: (obj: any) => {
        return !!obj.selectToRankEnabled;
      },
      visible: true,
      isSerializable: true,
    },
    {
      name: "selectToRankEmptyRankedAreaText:text",
      serializationProperty: "locSelectToRankEmptyRankedAreaText",
      allowEmpty: true,
      dependsOn: "selectToRankEnabled",
      visibleIf: (obj: any) => {
        return !!obj.selectToRankEnabled;
      },
    },
    {
      name: "selectToRankEmptyUnrankedAreaText:text",
      serializationProperty: "locSelectToRankEmptyUnrankedAreaText",
      allowEmpty: true,
      dependsOn: "selectToRankEnabled",
      visibleIf: (obj: any) => {
        return !!obj.selectToRankEnabled;
      },
    },
    {
      name: "maxSelectedChoices:number",
      visible: true,
      default: 0,
      dependsOn: "selectToRankEnabled",
      visibleIf: (obj: any) => {
        return !!obj.selectToRankEnabled;
      },
      isSerializable: true
    },
    { name: "minSelectedChoices:number",
      visible: true,
      default: 0,
      dependsOn: "selectToRankEnabled",
      visibleIf: (obj: any) => {
        return !!obj.selectToRankEnabled;
      },
      isSerializable: true
    },
    { name: "itemComponent", visible: false, default: "sv-ranking-item" },
  ],
  function () {
    return new QuestionRankingModel("");
  },
  "checkbox"
);

QuestionFactory.Instance.registerQuestion("ranking", (name) => {
  const q: QuestionRankingModel = new QuestionRankingModel(name);
  q.choices = QuestionFactory.DefaultChoices;
  return q;
});
