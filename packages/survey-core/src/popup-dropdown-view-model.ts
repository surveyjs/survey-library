import { property } from "./decorators";
import { PopupUtils, INumberPosition, IPosition, Rect, VerticalPosition } from "./utils/popup";
import { CssClassBuilder } from "./utils/cssClassBuilder";
import { PopupModel } from "./popup";
import { PopupBaseViewModel } from "./popup-view-model";
import { IsTouch } from "./utils/devices";
import { SurveyModel } from "./survey";
import { DomDocumentHelper, DomWindowHelper } from "./global_variables_utils";
import { IAction } from "./actions/action";
import { findScrollableParent, getRootNode } from "./utils/dom-utils";

// How far, in pixels, a scroll can move the target from the place where its popup opened before the popup closes
const maxTargetShift = 120;

export class PopupDropdownViewModel extends PopupBaseViewModel {
  private scrollEventTargets: Array<EventTarget> = undefined;
  private scrollPositionFrame: number = undefined;
  private scrollEventCallBack = (event: any) => {
    // A scroll event dispatched by script (the survey's lazy rendering check) is not a scroll of the page.
    if (event?.isTrusted === false) return;
    if (this.isOverlay && IsTouch) {
      event.stopPropagation();
      event.preventDefault();
      return;
    }
    if (!this.isOverlay && this.model.shouldUpdatePositionOnScroll()) {
      this.scheduleScrollPositionUpdate();
      return;
    }
    this.model.followTargetOrHide();
  };
  private followTargetCallback = (): boolean => !this.isOverlay && this.followTarget();
  // Where the popup and its target stand since the popup was positioned
  private followStart: { target: HTMLElement, targetPosition: INumberPosition, layerPosition: INumberPosition, top: number, left: number } = undefined;

  // The popup moves together with its target and keeps its side and size. Returns false when the popup has to close:
  // the target has moved too far or has left the scrolled area.
  private followTarget(): boolean {
    const start = this.followStart;
    const target = this.getTargetElement();
    if (!start || !target || target !== start.target) return false;
    const position = this.getScreenPosition(target);
    const shiftTop = position.top - start.targetPosition.top;
    const shiftLeft = position.left - start.targetPosition.left;
    // A popup inside a transformed element moves with the page on its own
    const layerPosition = this.getLayerPosition();
    this.top = start.top + shiftTop - (layerPosition.top - start.layerPosition.top) + "px";
    this.left = start.left + shiftLeft - (layerPosition.left - start.layerPosition.left) + "px";
    return Math.max(Math.abs(shiftTop), Math.abs(shiftLeft)) <= maxTargetShift && this.isTargetInScrollArea();
  }
  private updateFollowStart(): void {
    const target = this.getTargetElement();
    const top = parseFloat(this.top);
    const left = parseFloat(this.left);
    this.followStart = !target || isNaN(top) || isNaN(left) ? undefined :
      { target: target, targetPosition: this.getScreenPosition(target), layerPosition: this.getLayerPosition(), top: top, left: left };
  }
  private isTargetInScrollArea(): boolean {
    const area = this.getScrollAreaRect(this.getAvailableAreaRect());
    const rect = !!area ? this.getTargetElementRect(area) : undefined;
    return !!rect && rect.bottom >= 0 && rect.top <= area.height && rect.right >= 0 && rect.left <= area.width;
  }
  private getScreenPosition(element: Element): INumberPosition {
    const rect = element.getBoundingClientRect();
    return { top: rect.top, left: rect.left };
  }
  // The element that the popup's top and left are counted from
  private getLayerPosition(): INumberPosition {
    const layer = (<HTMLElement>this.container?.querySelector(this.containerSelector))?.offsetParent;
    return !!layer ? this.getScreenPosition(layer) : { top: 0, left: 0 };
  }
  private cancelScrollPositionUpdate(): void {
    if (this.scrollPositionFrame === undefined) return;
    DomWindowHelper.cancelAnimationFrame(this.scrollPositionFrame);
    this.scrollPositionFrame = undefined;
  }
  // Scroll events arrive for the whole gesture. One measure per frame keeps the list on the input.
  private scheduleScrollPositionUpdate(): void {
    if (this.scrollPositionFrame !== undefined) return;
    const frame = DomWindowHelper.requestAnimationFrame(() => {
      this.scrollPositionFrame = undefined;
      if (this.isDisposed || !this.model?.isVisible || this.isOverlay) return;
      // Reset the height first: a list shrunk at the bottom of the window has to grow again
      // once the scroll moves the input back into open space.
      this.updatePosition(true, false, true);
    });
    if (frame === null) {
      if (!this.isDisposed && this.model?.isVisible && !this.isOverlay) {
        this.updatePosition(true, false, true);
      }
      return;
    }
    this.scrollPositionFrame = frame;
  }
  private visualViewportChangedCallback = () => {
    if (!DomWindowHelper.isAvailable()) return;

    const visualViewport = DomWindowHelper.getVisualViewport();
    const documentElement = DomDocumentHelper.getDocumentElement();
    if (!!documentElement && !!visualViewport) {
      const scale = visualViewport.scale || 1;
      documentElement.style.setProperty("--sv-popup-overlay-height", `${visualViewport.height * scale}px`);
      const offsetTop = scale === 1 ? visualViewport.offsetTop : 0;
      documentElement.style.setProperty("--sv-popup-overlay-top", `${offsetTop}px`);
    }
  };
  // The side of the target that the popup is on since it opened. New content (a search in the list) does not move
  // the popup to the other side while it fits on this one. The side is chosen anew for another target and a window resize.
  private openedSide: { target: HTMLElement, position: VerticalPosition };
  private resizeWindowCallback = () => {
    this.openedSide = undefined;
    if (!this.isOverlay) {
      this.updatePosition(true, SurveyModel.platform === "vue" || SurveyModel.platform === "vue3" || SurveyModel.platform == "react" || SurveyModel.platform == "js-ui");
    }
  };
  private clientY: number = 0;

  private touchStartEventCallback = (event: any) => {
    this.clientY = event.touches[0].clientY;
  };
  private touchMoveEventCallback = (event: any) => {
    this.preventScrollOuside(event, this.clientY - event.changedTouches[0].clientY);
  };
  private onFooterActionsUpdated = (_: PopupModel, options: { actions: Array<IAction> }): void => {
    this.footerToolbar.setItems(options.actions);
  };

  protected createFooterActionBar(): void {
    super.createFooterActionBar();
    this.footerToolbar.setActionsAppearance({ style: "brand", mode: "tertiary", size: "small" });
    this.footerToolbar.containerCss = "sv-menu-footer-action-bar";
    let footerActions = [
      <IAction>{
        id: "cancel",
        visibleIndex: 10,
        title: this.cancelButtonText,
        innerCss: "sv-popup__button sv-popup__button--cancel",
        action: () => { this.cancel(); }
      }
    ];

    footerActions = this.model.updateFooterActions(footerActions);
    this.footerToolbarValue.setItems(footerActions);
    this.model.onFooterActionsUpdated.remove(this.onFooterActionsUpdated);
    this.model.onFooterActionsUpdated.add(this.onFooterActionsUpdated);
  }

  protected getAvailableAreaRect(): Rect {
    const areaElement: HTMLElement = this.model.getAreaCallback ? this.model.getAreaCallback(this.container) : undefined;
    if (areaElement) {
      const areaRect = areaElement.getBoundingClientRect();
      return new Rect(areaRect.x, areaRect.y, areaRect.width, areaRect.height);
    }
    return new Rect(0, 0, DomWindowHelper.getInnerWidth(), DomWindowHelper.getInnerHeight());
  }
  // The screen the list can use while its page scrolls. The positioning area can be a container
  // taller than the window (the creator root follows the page). Clip it to the window, then to
  // every vertical scroller between the input and the document. The list closes or shrinks at
  // that edge. Undefined means none of the area is on screen.
  private getScrollAreaRect(screen: Rect): Rect | undefined {
    const target = this.getTargetElement();
    if (!target) return screen;
    let left = screen.left;
    let top = screen.top;
    let right = screen.left + screen.width;
    let bottom = screen.top + screen.height;
    if (DomWindowHelper.isAvailable()) {
      left = Math.max(left, 0);
      top = Math.max(top, 0);
      right = Math.min(right, DomWindowHelper.getInnerWidth());
      bottom = Math.min(bottom, DomWindowHelper.getInnerHeight());
    }
    const docElement = DomDocumentHelper.getDocumentElement();
    let current = target.parentElement;
    while(!!current && current !== docElement) {
      const style = DomDocumentHelper.getComputedStyle(<HTMLElement>current);
      const scrollsY = !!style && (style.overflowY === "auto" || style.overflowY === "scroll")
        && current.scrollHeight > current.clientHeight + 1;
      if (scrollsY) {
        const rect = current.getBoundingClientRect();
        left = Math.max(left, rect.left);
        top = Math.max(top, rect.top);
        right = Math.min(right, rect.right);
        bottom = Math.min(bottom, rect.bottom);
      }
      current = current.parentElement;
    }
    if (right - left < 1 || bottom - top < 1) return undefined;
    return new Rect(left, top, right - left, bottom - top);
  }
  protected getTargetElement(): HTMLElement {
    const componentRoot = this.container;
    let targetElement: HTMLElement = this.model.getTargetCallback ? this.model.getTargetCallback(componentRoot) : undefined;

    if (!!componentRoot && !!componentRoot.parentElement && !this.isModal && !targetElement) {
      targetElement = componentRoot.parentElement;
    }
    return targetElement;
  }
  protected getTargetElementRect(areaRect: Rect): Rect {
    const targetElement = this.getTargetElement();
    if (!targetElement) return null;
    const rect = targetElement.getBoundingClientRect();
    return new Rect(rect.left - areaRect.left, rect.top - areaRect.top, rect.width, rect.height);
  }
  private getWidthTargetRect(areaRect: Rect): Rect {
    const widthTarget = this.model.getWidthTargetCallback?.(this.container);
    if (!widthTarget) return undefined;
    const rect = widthTarget.getBoundingClientRect();
    if (!rect?.width) return undefined;
    return new Rect(rect.left - areaRect.left, rect.top - areaRect.top, rect.width, rect.height);
  }

  private getScrollEventTargets(): Array<EventTarget> {
    const targets: Array<EventTarget> = [];
    const win = DomWindowHelper.getWindow();
    if (!!win) targets.push(win);

    const targetElement = this.getTargetElement();
    if (!targetElement) return targets;

    const docElement = DomDocumentHelper.getDocumentElement();
    let current: Element = targetElement.parentElement;
    while(!!current && current !== docElement) {
      const scrollableParent = findScrollableParent(current);
      if (!scrollableParent || scrollableParent === docElement || !scrollableParent.addEventListener) break;
      targets.push(scrollableParent);
      current = scrollableParent.parentElement;
    }
    return targets;
  }
  private subscribeOnScrollEvents(): void {
    this.scrollEventTargets = this.getScrollEventTargets();
    this.scrollEventTargets.forEach(target => target.addEventListener("scroll", this.scrollEventCallBack));
  }
  private unsubscribeFromScrollEvents(): void {
    if (!this.scrollEventTargets) return;
    this.scrollEventTargets.forEach(target => target.removeEventListener("scroll", this.scrollEventCallBack));
    this.scrollEventTargets = undefined;
  }

  // The list follows the input. The edge that sits on the input closes the list once it leaves the
  // screen: the top edge when the list opens downward, the bottom edge when it opens upward.
  private isPopupEdgeOutOfView(top: number, height: number, areaHeight: number, marginTop: number, verticalPosition: string): boolean {
    if (verticalPosition === "top") {
      const bottom = top + height;
      return bottom < 0 || bottom > areaHeight;
    }
    return top < -marginTop || top > areaHeight;
  }
  private _updatePosition(closeIfTopOutOfView = false) {
    const screen = this.getAvailableAreaRect();
    const area = closeIfTopOutOfView ? this.getScrollAreaRect(screen) : screen;
    if (!area) {
      this.hidePopup();
      return;
    }
    const targetElementRect = this.getTargetElementRect(area);
    if (!targetElementRect) return;
    const popupContainer = <HTMLElement>this.container?.querySelector(this.containerSelector);
    if (!popupContainer) return;
    const fixedPopupContainer = <HTMLElement>this.container?.querySelector(this.fixedPopupContainer) as HTMLElement;
    const scrollContent = <HTMLElement>popupContainer.querySelector(this.scrollingContentSelector);
    const popupComputedStyle = DomDocumentHelper.getComputedStyle(popupContainer);
    if (!popupComputedStyle) return;
    const marginLeft = (parseFloat(popupComputedStyle.marginLeft) || 0);
    const marginRight = (parseFloat(popupComputedStyle.marginRight) || 0);
    const marginTop = (parseFloat(popupComputedStyle.marginTop) || 0);
    const marginBottom = (parseFloat(popupComputedStyle.marginBottom) || 0);
    let height = popupContainer.offsetHeight - scrollContent.offsetHeight + scrollContent.scrollHeight;
    const width = popupContainer.getBoundingClientRect().width;
    const widthTargetRect = (this.model.setWidthByTarget && this.getWidthTargetRect(area)) || targetElementRect;
    this.model.setWidthByTarget && (this.minWidth = widthTargetRect.width + "px");
    let verticalPosition = this.model.verticalPosition;
    const target = this.getTargetElement();

    let actualHorizontalPosition = this.getActualHorizontalPosition();

    if (DomWindowHelper.isAvailable()) {
      const heightValues = [height, DomWindowHelper.getInnerHeight() * 0.9, DomWindowHelper.getVisualViewport()?.height];
      height = Math.ceil(Math.min(...heightValues.filter((each) => typeof each === "number")));
      // A scroll keeps the side the list opened on. Flipping it would turn "the edge on the
      // input left the screen" into a list on the other side, instead of closing or resizing.
      const openedVertically = this.popupDirection === "top" || this.popupDirection === "bottom";
      if (!(closeIfTopOutOfView && openedVertically)) {
        verticalPosition = PopupUtils.updateVerticalPosition(
          targetElementRect,
          height,
          this.model.horizontalPosition,
          this.openedSide?.target === target ? this.openedSide.position : this.model.verticalPosition,
          area.height
        );
      } else {
        verticalPosition = this.popupDirection === "top" ? "top" : "bottom";
      }

      actualHorizontalPosition = PopupUtils.updateHorizontalPosition(
        targetElementRect,
        width,
        actualHorizontalPosition,
        area.width
      );
    }
    this.openedSide = { target: target, position: verticalPosition };
    this.popupDirection = PopupUtils.calculatePopupDirection(
      verticalPosition,
      actualHorizontalPosition
    );
    const pos = PopupUtils.calculatePosition(
      targetElementRect,
      height,
      width + marginLeft + marginRight,
      verticalPosition,
      actualHorizontalPosition,
      this.model.positionMode
    );

    if (closeIfTopOutOfView && this.isPopupEdgeOutOfView(pos.top, height, area.height, marginTop, verticalPosition)) {
      this.hidePopup();
      return;
    }
    if (DomWindowHelper.isAvailable()) {
      const newVerticalDimensions = PopupUtils.getCorrectedVerticalDimensions(
        pos.top,
        height,
        area.height,
        verticalPosition,
        this.model.canShrink,
        { top: marginTop, bottom: marginBottom }
      );
      if (!!newVerticalDimensions) {
        // No room left at the screen edge: closing beats a zero-height list.
        if (closeIfTopOutOfView && newVerticalDimensions.height <= 0) {
          this.hidePopup();
          return;
        }
        this.height = newVerticalDimensions.height + "px";
        pos.top = newVerticalDimensions.top;
      }

      if (this.model.setWidthByTarget) {
        this.width = widthTargetRect.width + "px";
        pos.left = widthTargetRect.left;
      } else {
        const newHorizontalDimensions = PopupUtils.updateHorizontalDimensions(
          pos.left,
          width,
          DomWindowHelper.getInnerWidth(),
          actualHorizontalPosition,
          this.model.positionMode,
          { left: marginLeft, right: marginRight }
        );
        if (!!newHorizontalDimensions) {
          this.width = newHorizontalDimensions.width ? newHorizontalDimensions.width + "px" : undefined;
          pos.left = newHorizontalDimensions.left;
        }
      }
    }
    if (!!fixedPopupContainer) {
      const rect = fixedPopupContainer.getBoundingClientRect();
      pos.top -= rect.top;
      pos.left -= rect.left;
    }

    if (this.showHeader) {
      this.pointerTarget = PopupUtils.calculatePointerTarget(
        targetElementRect,
        pos.top,
        pos.left,
        verticalPosition,
        actualHorizontalPosition,
        marginLeft,
        marginRight
      );
      this.pointerTarget.top += "px";
      this.pointerTarget.left += "px";
    }

    pos.left += area.left;
    pos.top += area.top;

    this.left = pos.left + "px";
    this.top = pos.top + "px";
  }

  protected getActualHorizontalPosition(): "left" | "center" | "right" {
    let actualHorizontalPosition = this.model.horizontalPosition;
    if (DomDocumentHelper.isAvailable()) {
      let isRtl = DomDocumentHelper.isRtlDirection();
      if (isRtl) {
        if (this.model.horizontalPosition === "left") {
          actualHorizontalPosition = "right";
        } else if (this.model.horizontalPosition === "right") {
          actualHorizontalPosition = "left";
        }
      }
    }
    return actualHorizontalPosition;
  }
  protected getStyleClass(): CssClassBuilder {
    const displayMode = this.model.getDisplayMode();
    return super.getStyleClass()
      .append("sv-popup--menu-phone", displayMode === "menu-overlay")
      .append("sv-popup--menu-tablet", displayMode === "menu-popup-overlay")
      .append("sv-popup--menu-popup", displayMode === "menu-popup")
      .append("sv-popup--show-pointer", displayMode === "menu-popup" && this.showHeader)
      .append(`sv-popup--${this.popupDirection}`, displayMode === "menu-popup" && (this.showHeader || this.popupDirection == "top" || this.popupDirection == "bottom"));
  }
  // An overlay has no pointer: its header is the close button, when the popup asks for one.
  protected getShowHeader(): boolean {
    return this.isOverlay ? this.getShowCloseButton() : this.model.showPointer;
  }
  protected getPopupHeaderTemplate(): string {
    return this.isOverlay ? "popup-close-button" : "popup-pointer";
  }

  @property({ defaultValue: "left" }) popupDirection: string;
  @property({ defaultValue: { left: "0px", top: "0px" } }) pointerTarget: IPosition;

  private recalculatePositionHandler: (_: any, options: { isResetHeight: boolean }) => void;

  constructor(model: PopupModel) {
    super(model);
    this.model.onRecalculatePosition.add(this.recalculatePositionHandler);
  }
  public setComponentElement(componentRoot: HTMLElement): void {
    super.setComponentElement(componentRoot);
  }
  public resetComponentElement() {
    super.resetComponentElement();
  }
  public updateOnShowing(): void {
    const root = getRootNode(this.container);
    if (!root) return;
    this.prevActiveElement = <HTMLElement>root.activeElement;

    if (this.isOverlay) {
      this.resetDimensionsAndPositionStyleProperties();
    } else {
      this.updatePosition(true, false);
    }

    this.switchFocus();
    DomWindowHelper.addEventListener("resize", this.resizeWindowCallback);
    if (this.shouldCreateResizeCallback) {
      const visualViewport = DomWindowHelper.getVisualViewport();
      if (!!visualViewport) {
        visualViewport.addEventListener("resize", this.visualViewportChangedCallback);
        visualViewport.addEventListener("scroll", this.visualViewportChangedCallback);
      }
      if (this.container) {
        this.container.addEventListener("touchstart", this.touchStartEventCallback);
        this.container.addEventListener("touchmove", this.touchMoveEventCallback);
      }
      this.visualViewportChangedCallback();
    }
    this.model.followTargetCallback = this.followTargetCallback;
    this.subscribeOnScrollEvents();
    this._isPositionSetValue = true;
  }
  private get shouldCreateResizeCallback(): boolean {
    return !!DomWindowHelper.getVisualViewport() && this.isOverlay;
  }

  // hideOnFocusOut: the focus left the popup - for the page, or for nowhere (a click on the page's empty
  // space, another window). It stays where it went: taken back to the element that had it before the
  // popup, it would leave what the user moved to - another popup's search box, an input of the page.
  public blur(event?: Event): void {
    super.blur(event);
    if (!this.isFocusLeaving(<FocusEvent>event)) return;
    this.prevActiveElement = undefined;
    this.hidePopup();
  }
  // Not leaving: the focus moves within the popup - its layer takes the focus of a click on the popup's
  // empty space, and a popup opened from it is drawn inside it (only a modal one is mounted elsewhere).
  // An element removed by a redraw is not left either.
  private isFocusLeaving(event: FocusEvent): boolean {
    if (!this.model.hideOnFocusOut || !this.model.isVisible || !event) return false;
    const next = <Node>event.relatedTarget;
    if (!next) return !!event.target && (<Node>event.target).isConnected;
    return !this.container || !this.container.contains(next);
  }
  // hideOnFocusOut: the popup takes the focus 100 ms after it shows. A focus moved off the element that
  // had it at the show - a quick click on another chip, on the page - has left the popup before it took
  // the focus: the popup hides, and the focus stays where it went.
  protected canFocusFirstInput(): boolean {
    if (!this.model.hideOnFocusOut || !this.model.isVisible) return true;
    const active = getRootNode(this.container)?.activeElement || null;
    if (active === (this.prevActiveElement || null) || (!!active && this.container.contains(active))) return true;
    this.prevActiveElement = undefined;
    this.hidePopup();
    return false;
  }

  public updatePosition(isResetHeight: boolean, isDelayUpdating = true, closeIfTopOutOfView = false): void {
    if (isResetHeight) {
      this.height = "auto";
    }

    if (isDelayUpdating) {
      setTimeout(() => {
        this._updatePosition(closeIfTopOutOfView);
        this.updateFollowStart();
      }, 1);
    } else {
      this._updatePosition(closeIfTopOutOfView);
      this.updateFollowStart();
    }
  }

  public updateOnHiding(): void {
    this.cancelScrollPositionUpdate();
    this.followStart = undefined;
    this.openedSide = undefined;
    if (this.model?.followTargetCallback === this.followTargetCallback)this.model.followTargetCallback = undefined;
    super.updateOnHiding();
    DomWindowHelper.removeEventListener("resize", this.resizeWindowCallback);
    if (this.shouldCreateResizeCallback) {
      const visualViewport = DomWindowHelper.getVisualViewport();
      if (!!visualViewport) {
        visualViewport.removeEventListener("resize", this.visualViewportChangedCallback);
        visualViewport.removeEventListener("scroll", this.visualViewportChangedCallback);
      }
      if (this.container) {
        this.container.removeEventListener("touchstart", this.touchStartEventCallback);
        this.container.removeEventListener("touchmove", this.touchMoveEventCallback);
      }
    }
    this.unsubscribeFromScrollEvents();

    if (!this.isDisposed) {
      this.top = undefined;
      this.left = undefined;
      this.height = undefined;
      this.width = undefined;
      this.minWidth = undefined;
    }
  }

  protected onModelChanging(newModel: PopupModel) {
    if (!!this.model) {
      this.model.onRecalculatePosition.remove(this.recalculatePositionHandler);
    }
    if (!this.recalculatePositionHandler) {
      this.recalculatePositionHandler = (_: any, options: { isResetHeight: boolean, closeIfTopOutOfView?: boolean }) => {
        if (!this.isOverlay && this.model.isVisible) {
          this.updatePosition(options.isResetHeight, true, !!options.closeIfTopOutOfView);
        }
      };
    }
    super.onModelChanging(newModel);
    newModel.onRecalculatePosition.add(this.recalculatePositionHandler);
  }

  public dispose(): void {
    super.dispose();
    this.updateOnHiding();
    if (!!this.model) {
      this.model.onRecalculatePosition.remove(this.recalculatePositionHandler);
      this.model.onFooterActionsUpdated.remove(this.onFooterActionsUpdated);
      this.recalculatePositionHandler = undefined;
    }
    this.resetComponentElement();
  }
}