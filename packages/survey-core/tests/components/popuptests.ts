import { PopupUtils, Rect } from "../../src/utils/popup";
import { IPopupOptionsBase, PopupModel } from "../../src/popup";
import { PopupBaseViewModel } from "../../src/popup-view-model";
import { createPopupViewModel } from "../../src/popup-utils";
import { surveyLocalization } from "../../src/surveyStrings";
import { PopupDropdownViewModel } from "../../src/popup-dropdown-view-model";
import { PopupModalViewModel } from "../../src/popup-modal-view-model";
import { englishStrings } from "../../src/localization/english";
import { germanSurveyStrings } from "../../src/localization/german";
import { settings, ISurveyEnvironment } from "../../src/settings";
import { AnimationOptions, AnimationUtils } from "../../src/utils/animation";
import { ListModel } from "../../src/list";
import { Action, IAction } from "../../src/actions/action";
import { activateLazyRenderingChecks } from "../../src/utils/dom-utils";
import { SurveyModel } from "../../src/survey";
import { QuestionDropdownModel } from "../../src/question_dropdown";

import { describe, test, expect, vi, afterEach, afterAll } from "vitest";
// const popupTemplate = require("html-loader?interpolate!val-loader!../../../../src/knockout/components/popup/popup.html");

const popupTemplate = `<div>
  <!-- ko with: popupViewModel -->
  <div class="sv-popup" tabindex="-1"
    data-bind="visible: isVisible, click: function(data, event) { clickOutside(event); return true; }, class: styleClass, event: { keydown: function(data, event) { onKeyDown(event); return true; } }">
    <div class="sv-popup__container"
      data-bind="style: { left: left, top: top, height: height, minWidth: minWidth, width: width }, click: function() { return true; }, clickBubble: false">
      <!-- ko if: $data.showHeader -->
      <!-- ko template: { name: $data.popupHeaderTemplate, data: $data } -->
      <!-- /ko -->
      <!-- /ko -->
      <div class="sv-popup__body-content">
        <!-- ko if: !!title  -->
        <div class="sv-popup__body-header" data-bind="text: title"></div>
        <!-- /ko -->
        <div class="sv-popup__scrolling-content">
          <div class="sv-popup__content"
            data-bind="component: { name: contentComponentName, params: contentComponentData }"></div>
        </div>
        <!-- ko if: showFooter  -->
        <div class="sv-popup__body-footer">
          <!-- ko component: { name: "sv-action-bar", params: { model: $data.footerToolbar } } -->
          <!-- /ko -->
        </div>
        <!-- /ko -->
      </div>
    </div>
  </div>
  <!-- /ko -->
</div>
`;

describe("Popup", () => {
  function addElementIntoBody(element: HTMLElement) {
    document.body.style.margin = "0px";
    document.body.appendChild(element);
  }
  function getPopupContainer(root: HTMLElement) {
    return <HTMLElement>root?.querySelector(".sv-popup__container");
  }

  // jsdom does not perform layout, so getBoundingClientRect/offsetWidth/offsetHeight
  // always report 0 even when an inline style sets a size. The popup positioning
  // tests below need real values; this helper exposes them deterministically.
  function stubElementLayout(el: HTMLElement, rect: { left?: number, top?: number, width?: number, height?: number, scrollHeight?: number }) {
    const left = rect.left || 0;
    const top = rect.top || 0;
    const width = rect.width || 0;
    const height = rect.height || 0;
    const scrollHeight = rect.scrollHeight ?? height;
    Object.defineProperty(el, "offsetWidth", { configurable: true, value: width });
    Object.defineProperty(el, "offsetHeight", { configurable: true, value: height });
    Object.defineProperty(el, "scrollHeight", { configurable: true, value: scrollHeight });
    el.getBoundingClientRect = () => ({
      x: left, y: top, left, top, width, height,
      right: left + width, bottom: top + height,
      toJSON() { return this; }
    } as DOMRect);
  }
  // Reads the px value from an inline style (e.g., "200px") and stubs layout to match.
  function stubFromInlineStyle(el: HTMLElement) {
    const px = (v: string) => parseFloat(v) || 0;
    stubElementLayout(el, {
      left: px(el.style.left),
      top: px(el.style.top),
      width: px(el.style.width),
      height: px(el.style.height),
    });
  }

  function createPopupViewModelTest(model: PopupModel, target: HTMLElement) {
    model.getTargetCallback = () => target;
    return createPopupViewModel(model);
  }

  const targetRect = {
    left: 20,
    top: 20,
    width: 50,
    height: 50,
    right: 70,
    bottom: 70,
  };

  //TODO: disable setTimeout when testing
  const toggleVisibility = PopupModel.prototype.toggleVisibility;
  PopupModel.prototype.toggleVisibility = function () {
    var prevSetTimeout = window.setTimeout;
    (<any>window).setTimeout = function (callback: any) {
      callback();
    };
    try {
      toggleVisibility.apply(this, arguments);
    } finally {
      window.setTimeout = prevSetTimeout;
    }
  };
  // The patch above is made at collect time, and src classes stay in the worker after this file.
  afterAll(() => {
    PopupModel.prototype.toggleVisibility = toggleVisibility;
  });
  // addElementIntoBody and the RTL and overlay tests write dir and styles on <html> and <body>.
  afterEach(() => {
    document.documentElement.removeAttribute("dir");
    document.documentElement.removeAttribute("style");
    document.body.removeAttribute("style");
  });
  //

  test("PopupModel defaults", () => {
    const data = {};
    const model: PopupModel = new PopupModel("sv-list", data);

    expect(model.contentComponentName).toBe("sv-list");
    expect(model.contentComponentData).toBe(data);
    expect(model.verticalPosition).toBe("bottom");
    expect(model.horizontalPosition).toBe("left");
    expect(model.showPointer).toBe(true);
    expect(model.isModal).toBe(false);
    expect(typeof model.onCancel).toBe("function");
    expect(typeof model.onApply).toBe("function");
    expect(typeof model.onHide).toBe("function");
    expect(typeof model.onShow).toBe("function");
    expect(model.cssClass).toBe("");
    expect(model.onVisibilityChanged.isEmpty).toBeTruthy();
  });

  test("PopupModel toggleVisibility", () => {
    const data = {};
    const model: PopupModel = new PopupModel("sv-list", data);

    let trace = "";

    model.toggleVisibility();
    expect(trace).toBe("");

    model.onVisibilityChanged.add(() => {
      trace += "->onToggleVisibility";
    });

    model.toggleVisibility();
    expect(trace).toBe("->onToggleVisibility");
  });

  test("PopupDropdownViewModel defaults", () => {
    surveyLocalization.currentLocale = "";
    const data = {};
    const model: PopupModel = new PopupModel("sv-list", data);

    const targetElement: HTMLElement = document.createElement("div");
    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;

    expect(viewModel.contentComponentName).toBe("sv-list");
    expect(viewModel.contentComponentData).toBe(data);
    expect(viewModel.model.verticalPosition).toBe("bottom");
    expect(viewModel.model.horizontalPosition).toBe("left");
    expect(viewModel.showHeader).toBe(true);
    expect(viewModel.isModal).toBe(false);
    expect(typeof viewModel.model.onCancel).toBe("function");
    expect(typeof viewModel.model.onApply).toBe("function");
    expect(typeof viewModel.model.onHide).toBe("function");
    expect(typeof viewModel.model.onShow).toBe("function");
    expect(viewModel.model.cssClass).toBe("");

    //expect(ko.isWritableObservable(viewModel.top)).toBe(true);
    expect(viewModel.top).toBe("0px");
    //expect(ko.isWritableObservable(viewModel.left)).toBe(true);
    expect(viewModel.left).toBe("0px");
    //expect(ko.isWritableObservable(viewModel.popupDirection)).toBe(true);
    expect(viewModel.popupDirection).toBe("left");
    //expect(ko.isWritableObservable(viewModel.pointerTarget)).toBe(true);
    expect(viewModel.pointerTarget).toEqual({ left: "0px", top: "0px" });
    // expect(ko.isWritableObservable(viewModel.isVisible)).toBe(true);
    expect(viewModel.isVisible).toBe(false);

    const container: HTMLElement = viewModel.container;
    expect(!!container).toBe(true);
    expect(container.tagName).toBe("DIV");
    expect(container.innerHTML.indexOf('<div class="sv-popup"')).not.toBe(0);
    expect(container.parentElement.tagName).toBe("BODY");

    expect(viewModel.footerToolbar.actions.length).toBe(1);
    expect(viewModel.footerToolbar.actions[0].title).toBe(viewModel.cancelButtonText);

    viewModel.dispose();
    targetElement.remove();
  });

  test("PopupDropdownViewModel RTL", () => {
    surveyLocalization.currentLocale = "";
    const data = {};
    const model: PopupModel = new PopupModel("sv-list", data, { horizontalPosition: "right" });

    document.dir = "rtl";
    // jsdom does not propagate document.dir into computed style; set it on body too.
    document.body.style.direction = "rtl";
    const targetElement: HTMLElement = document.createElement("div");
    targetElement.style.position = "absolute";
    targetElement.style.top = "1000px";
    targetElement.style.left = "1000px";
    targetElement.style.width = "32px";
    targetElement.style.height = "24px";
    addElementIntoBody(targetElement);
    targetElement.parentElement.scrollTop = 0;
    targetElement.parentElement.scrollLeft = 0;
    stubFromInlineStyle(targetElement);

    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    try {
      viewModel.initializePopupContainer();
      viewModel.container.innerHTML = popupTemplate;
      let popupContainer = viewModel.container.querySelector(".sv-popup__container") as HTMLElement;
      popupContainer.style.width = "200px";
      popupContainer.style.height = "400px";
      popupContainer.style.margin = "8px";
      stubElementLayout(popupContainer, { width: 200, height: 400 });
      const scrollContent = popupContainer.querySelector(".sv-popup__scrolling-content") as HTMLElement;
      if (scrollContent) stubElementLayout(scrollContent, { width: 200, height: 400 });

      (<any>window).innerHeight = 2000;
      (<any>window).innerWidth = 2000;
      viewModel.updateOnShowing();

      viewModel.updatePosition(false, false);
      expect(viewModel.popupDirection).toBe("left");
    } finally {
      viewModel.dispose();
      targetElement.remove();
    }
  });

  test("PopupDropdownViewModel custom environment", () => {
    const data = {};
    const model: PopupModel = new PopupModel("sv-list", data);

    const shadowRootWrapper = document.createElement("div");
    const shadowRoot = shadowRootWrapper.attachShadow({ mode: "open" });

    const popupMountContainer = document.createElement("div");
    popupMountContainer.setAttribute("id", "shadowElement");
    shadowRoot.appendChild(popupMountContainer);

    const environment: ISurveyEnvironment = {
      ...settings.environment,
      root: shadowRoot,
      rootElement: shadowRoot,
      popupMountContainer
    };

    const savedEnvironment = settings.environment;
    settings.environment = environment as any;

    const targetElement: HTMLElement = document.createElement("div");
    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    try {
      viewModel.initializePopupContainer();
      viewModel.container.innerHTML = popupTemplate;

      const container: HTMLElement = viewModel.container;
      expect(!!container).toBe(true);
      expect(container.tagName).toBe("DIV");
      expect(container.innerHTML.indexOf('<div class="sv-popup"')).not.toBe(0);

      expect(container.parentElement?.tagName).toBe("DIV");
      expect(container.parentElement?.id).toBe("shadowElement");
    } finally {
      viewModel.dispose();
      targetElement.remove();
      popupMountContainer.remove();
      shadowRootWrapper.remove();
      settings.environment = savedEnvironment;
    }
  });

  test("PopupModalViewModel defaults", () => {
    surveyLocalization.currentLocale = "";
    const data = {};
    const model: PopupModel = new PopupModel("sv-list", data);
    model.isModal = true;
    const targetElement: HTMLElement = document.createElement("div");
    const viewModel: PopupModalViewModel = createPopupViewModelTest(model, targetElement) as PopupModalViewModel;
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;

    expect(viewModel.contentComponentName).toBe("sv-list");
    expect(viewModel.contentComponentData).toBe(data);
    expect(viewModel.model.verticalPosition).toBe("bottom");
    expect(viewModel.model.horizontalPosition).toBe("left");
    expect(viewModel.isModal).toBe(true);
    expect(typeof viewModel.model.onCancel).toBe("function");
    expect(typeof viewModel.model.onApply).toBe("function");
    expect(typeof viewModel.model.onHide).toBe("function");
    expect(typeof viewModel.model.onShow).toBe("function");
    expect(viewModel.model.cssClass).toBe("");
    expect(viewModel.isVisible).toBe(false);

    const container: HTMLElement = viewModel.container;
    expect(!!container).toBe(true);
    expect(container.tagName).toBe("DIV");
    expect(container.innerHTML.indexOf('<div class="sv-popup"')).not.toBe(0);
    expect(container.parentElement.tagName).toBe("BODY");

    expect(viewModel.applyButtonText).toBe("Apply");
    expect(viewModel.cancelButtonText).toBe("Cancel");
    expect(viewModel.footerToolbar.actions.length).toBe(2);
    expect(viewModel.footerToolbar.actions[0].title).toBe(viewModel.cancelButtonText);
    expect(viewModel.footerToolbar.actions[1].title).toBe(viewModel.applyButtonText);

    viewModel.dispose();
    targetElement.remove();
  });

  test("PopupModalViewModel getActualHorizontalPosition", () => {
    const model: PopupModel = new PopupModel("sv-list", {});
    const targetElement: HTMLElement = document.createElement("div");
    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;

    expect(viewModel.model.horizontalPosition).toBe("left");
    expect(viewModel["getActualHorizontalPosition"]()).toBe("left");

    document.body.style.direction = "rtl";
    expect(viewModel["getActualHorizontalPosition"]()).toBe("right");

    document.body.style.direction = "";
    expect(viewModel["getActualHorizontalPosition"]()).toBe("left");

    viewModel.dispose();
    targetElement.remove();
  });

  test("PopupViewModel styleClass", () => {
    const model: PopupModel = new PopupModel("sv-list", {});
    const targetElement: HTMLElement = document.createElement("div");
    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;

    expect(viewModel.styleClass).toBe("sv-popup--menu-popup sv-popup--show-pointer sv-popup--left");
    model.cssClass = "my-css-class";
    expect(viewModel.styleClass).toBe("my-css-class sv-popup--menu-popup sv-popup--show-pointer sv-popup--left");

    viewModel.popupDirection = "down";
    expect(viewModel.styleClass).toBe("my-css-class sv-popup--menu-popup sv-popup--show-pointer sv-popup--down");

    model.showPointer = false;
    expect(viewModel.styleClass).toBe("my-css-class sv-popup--menu-popup");

    viewModel.dispose();
    targetElement.remove();
  });

  test("PopupViewModel isVisible", () => {
    const model: PopupModel = new PopupModel("sv-list", {});
    const targetElement: HTMLElement = document.createElement("div");
    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;

    expect(viewModel.isVisible).toBe(false);
    expect(viewModel.top).toBe("0px");
    expect(viewModel.left).toBe("0px");
    expect(viewModel.popupDirection).toBe("left");
    expect(viewModel.pointerTarget).toEqual({ left: "0px", top: "0px" });

    let trace: string = "";
    model.onHide = () => {
      trace += "->onHide";
    };
    model.onShow = () => {
      trace += "->onShow";
    };

    model.toggleVisibility();

    //viewModel.isVisible(!viewModel.isVisible());
    expect(trace).toBe("->onShow");
    expect(viewModel.isVisible).toBe(true);
    expect(viewModel.top).toBe("0px");
    expect(viewModel.left).toBe("0px");
    expect(viewModel.popupDirection).toBe("left");
    expect(viewModel.pointerTarget.left).toBe("0px");
    expect(viewModel.pointerTarget.top).toBe("0px");
    trace = "";

    model.toggleVisibility();
    //viewModel.isVisible(!viewModel.isVisible());
    expect(trace).toBe("->onHide");
    expect(viewModel.isVisible).toBe(false);
    expect(viewModel.top).toBe("0px");
    expect(viewModel.left).toBe("0px");
    expect(viewModel.popupDirection).toBe("left");
    expect(viewModel.pointerTarget.left).toBe("0px");
    expect(viewModel.pointerTarget.top).toBe("0px");

    viewModel.dispose();
    targetElement.remove();
  });

  test("PopupModel toggleVisibility", () => {
    const model: PopupModel = new PopupModel("sv-list", {});
    const targetElement: HTMLElement = document.createElement("div");
    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;

    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;

    expect(viewModel.isVisible).toBe(false);
    expect(viewModel.top).toBe("0px");
    expect(viewModel.left).toBe("0px");
    expect(viewModel.popupDirection).toBe("left");
    expect(viewModel.pointerTarget).toEqual({ left: "0px", top: "0px" });

    let trace: string = "";
    model.onHide = () => {
      trace += "->onHide";
    };
    model.onShow = () => {
      trace += "->onShow";
    };

    model.toggleVisibility();
    //viewModel.isVisible(!viewModel.isVisible());
    expect(trace).toBe("->onShow");
    expect(viewModel.isVisible).toBe(true);
    expect(viewModel.top).toBe("0px");
    expect(viewModel.left).toBe("0px");
    expect(viewModel.popupDirection).toBe("left");
    expect(viewModel.pointerTarget.left).toBe("0px");
    expect(viewModel.pointerTarget.top).toBe("0px");
    trace = "";

    model.toggleVisibility();
    //viewModel.isVisible(!viewModel.isVisible());
    expect(trace).toBe("->onHide");
    expect(viewModel.isVisible).toBe(false);
    expect(viewModel.top).toBe("0px");
    expect(viewModel.left).toBe("0px");
    expect(viewModel.popupDirection).toBe("left");
    expect(viewModel.pointerTarget.left).toBe("0px");
    expect(viewModel.pointerTarget.top).toBe("0px");

    viewModel.dispose();
    targetElement.remove();
  });

  test("PopupModel PopupDropdownViewModel clickOutside", () => {
    const model: PopupModel = new PopupModel("sv-list", {});
    const targetElement: HTMLElement = document.createElement("div");
    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;

    expect(viewModel.isVisible).toBe(false);
    expect(viewModel.top).toBe("0px");
    expect(viewModel.left).toBe("0px");
    expect(viewModel.popupDirection).toBe("left");
    expect(viewModel.pointerTarget).toEqual({ left: "0px", top: "0px" });

    let trace: string = "";
    model.onHide = () => {
      trace += "->onHide";
    };
    model.onShow = () => {
      trace += "->onShow";
    };

    viewModel.clickOutside();
    expect(trace).toBe("");
    expect(viewModel.isVisible).toBe(false);
    expect(viewModel.top).toBe("0px");
    expect(viewModel.left).toBe("0px");
    expect(viewModel.popupDirection).toBe("left");
    expect(viewModel.pointerTarget).toEqual({ left: "0px", top: "0px" });
    trace = "";

    model.toggleVisibility();
    trace = "";
    viewModel.clickOutside();
    expect(trace).toBe("->onHide");
    expect(viewModel.isVisible).toBe(false);
    expect(viewModel.top).toBe("0px");
    expect(viewModel.left).toBe("0px");
    expect(viewModel.popupDirection).toBe("left");
    expect(viewModel.pointerTarget.left).toBe("0px");
    expect(viewModel.pointerTarget.top).toBe("0px");
    trace = "";

    viewModel.dispose();
    targetElement.remove();
  });

  test("PopupDropdownViewModel pointerTarget", () => {
    const model: PopupModel = new PopupModel("sv-list", {}, { horizontalPosition: "center", verticalPosition: "bottom" });
    const areaElement: HTMLElement = document.createElement("div");
    model.getAreaCallback = (container) => {
      areaElement.getBoundingClientRect = () => { return <DOMRect>{ bottom: 963, height: 871, left: 9, right: 773, top: 92, width: 764, x: 9, y: 92 }; };
      return areaElement;
    };
    const targetElement: HTMLElement = document.createElement("div");
    targetElement.getBoundingClientRect = () => { return <DOMRect>{ bottom: 292, height: 40, left: 220, right: 310, top: 252, width: 90, x: 220, y: 252 }; };
    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;
    let popupContainer = getPopupContainer(viewModel.container);
    popupContainer.style.width = "268px";
    popupContainer.style.height = "225px";
    stubElementLayout(popupContainer, { width: 268, height: 225 });
    const scrollContent = popupContainer.querySelector(".sv-popup__scrolling-content") as HTMLElement;
    if (scrollContent) stubElementLayout(scrollContent, { width: 268, height: 225 });

    let fixedPopupContainer = viewModel.container.querySelector(".sv-popup") as HTMLElement;
    fixedPopupContainer.getBoundingClientRect = () => { return <DOMRect>{ bottom: 953, height: 953, left: 0, right: 795, top: 0, width: 795, x: 0, y: 0 }; };

    model.toggleVisibility();
    viewModel.updatePosition(true, false);

    expect(viewModel.popupDirection).toBe("bottom");
    expect(viewModel.top).toBe("292px");
    expect(viewModel.left).toBe("131px");
    expect(viewModel.pointerTarget).toEqual({ left: "134px", top: "0px" });

    viewModel.dispose();
    targetElement.remove();
    areaElement.remove();
  });

  test("Escape in a popup opened inside a modal closes that popup only", () => {
    const model: PopupModel = new PopupModel("sv-list", {});
    model.isModal = true;
    let cancelCount = 0;
    model.onCancel = () => { cancelCount++; };
    const viewModel: PopupModalViewModel = createPopupViewModel(model) as PopupModalViewModel;
    const container = document.createElement("div");
    container.innerHTML = "<div class=\"sv-popup\"><button id=\"own\"></button><div class=\"sv-popup\"><ul><li id=\"nested\"></li></ul></div></div>";
    document.body.appendChild(container);
    viewModel.setComponentElement(container);
    model.isVisible = true;
    viewModel.onKeyDown({ key: "Escape", target: container.querySelector("#nested"), preventDefault: () => { } });
    expect([model.isVisible, cancelCount], "#1: the nested list's Escape").toEqual([true, 0]);
    // The nested list has closed.
    (<HTMLElement>container.querySelector("#nested").closest(".sv-popup")).style.display = "none";
    viewModel.onKeyDown({ key: "Escape", target: container.querySelector("#own"), preventDefault: () => { } });
    expect([model.isVisible, cancelCount], "#2: the modal's own Escape").toEqual([false, 1]);
    container.remove();
    viewModel.dispose();
  });
  test("Escape in a popup drawn inside another popup closes the inner one only", () => {
    const outer = new PopupModel("survey", {});
    const inner = new PopupModel("survey", {});
    const outerView = new PopupDropdownViewModel(outer);
    const innerView = new PopupDropdownViewModel(inner);
    const outerEl = document.createElement("div");
    const innerEl = document.createElement("div");
    const input = document.createElement("input");
    innerEl.appendChild(input);
    outerEl.appendChild(innerEl);
    document.body.appendChild(outerEl);
    outer.isVisible = true;
    inner.isVisible = true;
    innerEl.addEventListener("keydown", (event) => innerView.onKeyDown(event));
    outerEl.addEventListener("keydown", (event) => outerView.onKeyDown(event));
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(inner.isVisible, "the inner popup closes").toBe(false);
    expect(outer.isVisible, "the outer popup stays").toBe(true);
    outerEl.remove();
    innerView.dispose();
    outerView.dispose();
  });
  test("Escape on a dropdown editor in a modal whose list is shown closes the list only: the editor keeps the focus", () => {
    const model: PopupModel = new PopupModel("survey", {});
    model.isModal = true;
    let cancelCount = 0;
    model.onCancel = () => { cancelCount++; };
    const viewModel: PopupModalViewModel = createPopupViewModel(model) as PopupModalViewModel;
    const container = document.createElement("div");
    container.innerHTML = "<div class=\"sv-popup\"><div id=\"editor\" tabindex=\"0\"></div><div class=\"sv-popup\" id=\"list\"><ul><li></li></ul></div></div>";
    document.body.appendChild(container);
    viewModel.setComponentElement(container);
    model.isVisible = true;
    viewModel.onKeyDown({ key: "Escape", target: container.querySelector("#editor"), preventDefault: () => { } });
    expect([model.isVisible, cancelCount], "#1: the list is shown").toEqual([true, 0]);
    (<HTMLElement>container.querySelector("#list")).style.display = "none";
    viewModel.onKeyDown({ key: "Escape", target: container.querySelector("#editor"), preventDefault: () => { } });
    expect([model.isVisible, cancelCount], "#2: the list is hidden: the modal closes").toEqual([false, 1]);
    model.isVisible = true;
    // A renderer calls it once the modal is shown.
    viewModel.updateOnShowing();
    const list = <HTMLElement>container.querySelector("#list");
    list.style.display = "";
    // A renderer that hides the list in the editor's own handler: the modal reads the list as the key went down.
    const editor = container.querySelector("#editor");
    const onEditorKey = (): void => { list.style.display = "none"; };
    const onModalKey = (event: any): void => { viewModel.onKeyDown(event); };
    editor.addEventListener("keydown", onEditorKey);
    container.addEventListener("keydown", onModalKey);
    editor.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect([model.isVisible, cancelCount], "#3: the list was shown as the key went down").toEqual([true, 1]);
    editor.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect([model.isVisible, cancelCount], "#4: the next Escape closes the modal").toEqual([false, 2]);
    editor.removeEventListener("keydown", onEditorKey);
    container.removeEventListener("keydown", onModalKey);
    container.remove();
    viewModel.dispose();
  });
  test("PopupModel PopupModalViewModel clickOutside", () => {
    const model: PopupModel = new PopupModel("sv-list", {});
    const targetElement: HTMLElement = document.createElement("div");
    model.isModal = true;
    const viewModel: PopupModalViewModel = createPopupViewModelTest(model, targetElement) as PopupModalViewModel;
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;

    expect(viewModel.isVisible).toBe(false);

    let trace: string = "";
    model.onHide = () => {
      trace += "->onHide";
    };
    model.onShow = () => {
      trace += "->onShow";
    };

    model.toggleVisibility();
    trace = "";
    viewModel.clickOutside();
    expect(trace).toBe("");
    expect(viewModel.isVisible).toBe(true);
    trace = "";

    viewModel.dispose();
    targetElement.remove();
  });

  test("PopupModel cancel", () => {
    const model: PopupModel = new PopupModel("sv-list", {});
    const targetElement: HTMLElement = document.createElement("div");
    const viewModel: PopupBaseViewModel = createPopupViewModelTest(
      model,
      targetElement
    );
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;

    expect(viewModel.isVisible).toBe(false);

    let trace: string = "";
    model.onCancel = () => {
      trace += "->onCancel";
    };
    model.onHide = () => {
      trace += "->onHide";
    };
    model.onShow = () => {
      trace += "->onShow";
    };

    viewModel.cancel();
    expect(trace).toBe("->onCancel");
    expect(viewModel.isVisible).toBe(false);
    trace = "";

    model.toggleVisibility();
    trace = "";
    viewModel.cancel();
    expect(trace).toBe("->onCancel->onHide");
    expect(viewModel.isVisible).toBe(false);
    trace = "";

    model.isModal = true;
    model.toggleVisibility();
    trace = "";
    viewModel.cancel();
    expect(trace).toBe("->onCancel->onHide");
    expect(viewModel.isVisible).toBe(false);
    trace = "";

    viewModel.dispose();
    targetElement.remove();
  });

  test("PopupModel apply", () => {
    const model: PopupModel = new PopupModel("sv-list", {});
    model.isModal = true;
    const targetElement: HTMLElement = document.createElement("div");
    const viewModel: PopupModalViewModel = createPopupViewModelTest(model, targetElement) as PopupModalViewModel;
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;

    expect(viewModel.isVisible).toBe(false);

    let trace: string = "";
    model.onApply = () => {
      trace += "->onApply";
      return true;
    };
    model.onHide = () => {
      trace += "->onHide";
    };
    model.onShow = () => {
      trace += "->onShow";
    };

    viewModel.apply();
    expect(trace).toBe("->onApply");
    expect(viewModel.isVisible).toBe(false);
    trace = "";

    model.toggleVisibility();
    trace = "";
    viewModel.apply();
    expect(trace).toBe("->onApply->onHide");
    expect(viewModel.isVisible).toBe(false);
    trace = "";

    model.isModal = true;
    model.toggleVisibility();
    trace = "";
    viewModel.apply();
    expect(trace).toBe("->onApply->onHide");
    expect(viewModel.isVisible).toBe(false);
    trace = "";

    viewModel.dispose();
    targetElement.remove();
  });

  test("PopupModel apply when not allow", () => {
    const model: PopupModel = new PopupModel("sv-list", {});
    model.isModal = true;
    const targetElement: HTMLElement = document.createElement("div");
    const viewModel: PopupModalViewModel = createPopupViewModelTest(model, targetElement) as PopupModalViewModel;
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;

    expect(viewModel.isVisible).toBe(false);

    let canApply = false;
    model.onApply = (): boolean => {
      return canApply;
    };

    model.toggleVisibility();
    expect(viewModel.isVisible).toBe(true);
    viewModel.apply();
    expect(viewModel.isVisible).toBe(true);
    canApply = true;
    viewModel.apply();
    expect(viewModel.isVisible).toBe(false);

    viewModel.dispose();
    targetElement.remove();
  });

  test("PopupViewModel dispose", () => {
    const data = {};
    const model: PopupModel = new PopupModel("sv-list", data);

    const targetElement: HTMLElement = document.createElement("div");
    const viewModel: PopupBaseViewModel = createPopupViewModelTest(
      model,
      targetElement
    );
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;

    const container: HTMLElement = viewModel.container;

    viewModel.dispose();

    let trace: string = "";
    model.onHide = () => {
      trace += "->onHide";
    };
    model.onShow = () => {
      trace += "->onShow";
    };

    model.isVisible = true;
    expect(trace).toBe("");
    expect(!!viewModel.container).toBe(false);
    expect(container.tagName).toBe("DIV");
    expect(container.innerHTML.indexOf('<div class="sv-popup"')).not.toBe(0);

    targetElement.remove();
  });

  test("PopupViewModel initialize/dispose", () => {
    const data = {};
    const model: PopupModel = new PopupModel("sv-list", data);

    const targetElement: HTMLElement = document.createElement("div");
    const viewModel: PopupBaseViewModel = createPopupViewModelTest(
      model,
      targetElement
    );

    expect(!!viewModel.container).toBe(false);
    viewModel.initializePopupContainer();
    expect(!!viewModel.container).toBe(true);

    viewModel.dispose();
    expect(!!viewModel.container).toBe(false);

    targetElement.remove();
  });

  test("calculatePlacementPosition opens on the first side of the target where the popup fits", () => {
    // A 40x40 button at the right end of a field, in a 1000x700 area; the popup is 300x400
    const button = new Rect(600, 100, 40, 40);
    const order: Array<any> = ["bottom", "right", "left", "top"];
    expect(PopupUtils.calculatePlacementPosition(button, 300, 400, 1000, 700, order, "end"), "below, right edges lined up")
      .toEqual({ placement: "bottom", top: 140, left: 340 });
    expect(PopupUtils.calculatePlacementPosition(button, 300, 400, 1000, 700, order, "start"), "below, left edges lined up")
      .toEqual({ placement: "bottom", top: 140, left: 600 });
    expect(PopupUtils.calculatePlacementPosition(button, 300, 400, 1000, 700, order, "center"), "below, centered")
      .toEqual({ placement: "bottom", top: 140, left: 470 });

    const lowButton = new Rect(600, 400, 40, 40);
    expect(PopupUtils.calculatePlacementPosition(lowButton, 300, 400, 1000, 700, order, "end"), "no room below: on the right, the middles lined up")
      .toEqual({ placement: "right", top: 220, left: 640 });
    const lowButtonAtRightEdge = new Rect(900, 400, 40, 40);
    expect(PopupUtils.calculatePlacementPosition(lowButtonAtRightEdge, 300, 400, 1000, 700, order, "end"), "no room below and on the right: on the left")
      .toEqual({ placement: "left", top: 220, left: 600 });
    const lowButtonInNarrowArea = new Rect(150, 600, 40, 40);
    expect(PopupUtils.calculatePlacementPosition(lowButtonInNarrowArea, 300, 400, 400, 700, order, "end"), "only room above")
      .toEqual({ placement: "top", top: 200, left: 0 });
    const buttonInSmallArea = new Rect(200, 200, 40, 40);
    expect(PopupUtils.calculatePlacementPosition(buttonInSmallArea, 300, 400, 400, 500, order, "end"), "fits nowhere: over the button, inside the area, full size")
      .toEqual({ placement: "over", top: 100, left: 0 });
    expect(PopupUtils.calculatePlacementPosition(lowButton, 300, 800, 1000, 700, order, "end"), "taller than the area: at its top, the caller shrinks it")
      .toEqual({ placement: "over", top: 0, left: 340 });
    expect(PopupUtils.calculatePlacementPosition(buttonInSmallArea, 300, 400, 400, 500, order, "end", false, 12), "12px kept from the area edges")
      .toEqual({ placement: "over", top: 88, left: 12 });
    expect(PopupUtils.calculatePlacementPosition(new Rect(600, 100, 40, 40), 300, 400, 1000, 700, order, "end", false, 12).placement, "still fits below with the room kept")
      .toBe("bottom");
    expect(PopupUtils.calculatePlacementPosition(new Rect(600, 260, 40, 40), 300, 400, 1000, 700, order, "end", false, 12).placement, "below would touch the edge: on the right")
      .toBe("right");
    expect(PopupUtils.calculatePlacementPosition(new Rect(600, 100, 40, 40), 300, 400, 1000, 700, order, "end", false, 12, 8), "8px kept from the target")
      .toEqual({ placement: "bottom", top: 148, left: 340 });
    expect(PopupUtils.calculatePlacementPosition(new Rect(600, 245, 40, 40), 300, 400, 1000, 700, order, "end", false, 12, 8).placement, "the gap leaves less than 12px below")
      .toBe("right");
    expect(PopupUtils.calculatePlacementPosition(button, 300, 400, 1000, 700, order, "end", true), "right-to-left: end is the left edge")
      .toEqual({ placement: "bottom", top: 140, left: 600 });
    expect(PopupUtils.calculatePlacementPosition(lowButton, 300, 400, 1000, 700, order, "end", true), "right-to-left: the sides are mirrored")
      .toEqual({ placement: "left", top: 220, left: 300 });
  });

  test("Check calculatePosition method", () => {
    expect(PopupUtils.calculatePosition(<any>targetRect, 10, 20, "top", "left"), "top left").toEqual({ left: 0, top: 60 });
    expect(PopupUtils.calculatePosition(<any>targetRect, 10, 20, "top", "center"), "top center").toEqual({ left: 35, top: 10 });
    expect(PopupUtils.calculatePosition(<any>targetRect, 10, 20, "top", "right"), "top right").toEqual({ left: 70, top: 60 });

    expect(PopupUtils.calculatePosition(<any>targetRect, 10, 20, "middle", "left"), "middle left").toEqual({ left: 0, top: 40 });
    expect(PopupUtils.calculatePosition(<any>targetRect, 10, 20, "middle", "center"), "middle center").toEqual({ left: 35, top: 40 });
    expect(PopupUtils.calculatePosition(<any>targetRect, 10, 20, "middle", "right"), "middle right").toEqual({ left: 70, top: 40 });

    expect(PopupUtils.calculatePosition(<any>targetRect, 10, 20, "bottom", "left"), "bottom left").toEqual({ left: 0, top: 20 });
    expect(PopupUtils.calculatePosition(<any>targetRect, 10, 20, "bottom", "center"), "bottom center").toEqual({ left: 35, top: 70 });
    expect(PopupUtils.calculatePosition(<any>targetRect, 10, 20, "bottom", "right"), "bottom right").toEqual({ left: 70, top: 20 });

    //cases with pointer
    expect(PopupUtils.calculatePosition(<any>targetRect, 10, 20, "top", "left"/*, true*/)).toEqual({ left: 0, top: 60 });
    expect(PopupUtils.calculatePosition(<any>targetRect, 10, 20, "top", "right"/*, true*/)).toEqual({ left: 70, top: 60 });
    expect(PopupUtils.calculatePosition(<any>targetRect, 10, 20, "bottom", "left"/*, true*/)).toEqual({ left: 0, top: 20 });
    expect(PopupUtils.calculatePosition(<any>targetRect, 10, 20, "bottom", "right"/*, true*/)).toEqual({ left: 70, top: 20 });
  });

  test("Check calculatateDirection method", () => {
    expect(PopupUtils.calculatePopupDirection("top", "left")).toEqual("left");

    expect(PopupUtils.calculatePopupDirection("top", "center")).toEqual("top");

    expect(PopupUtils.calculatePopupDirection("top", "right")).toEqual("right");
    expect(PopupUtils.calculatePopupDirection("middle", "left")).toEqual("left");
    expect(PopupUtils.calculatePopupDirection("middle", "center")).toEqual(undefined);
    expect(PopupUtils.calculatePopupDirection("middle", "right")).toEqual("right");
    expect(PopupUtils.calculatePopupDirection("bottom", "left")).toEqual("left");
    expect(PopupUtils.calculatePopupDirection("bottom", "center")).toEqual("bottom");
    expect(PopupUtils.calculatePopupDirection("bottom", "right")).toEqual("right");
  });

  test("Check calculatePointer target method", () => {
    expect(PopupUtils.calculatePointerTarget(<any>targetRect, 10, 10, "top", "left")).toEqual({ left: 10, top: 35 });

    expect(PopupUtils.calculatePointerTarget(<any>targetRect, 10, 10, "top", "center")).toEqual({ left: 35, top: 10 });

    expect(PopupUtils.calculatePointerTarget(<any>targetRect, 10, 10, "top", "right")).toEqual({ left: 60, top: 35 });
    expect(PopupUtils.calculatePointerTarget(
      <any>targetRect,
      10,
      10,
      "middle",
      "left"
    )).toEqual({ left: 10, top: 35 });
    expect(PopupUtils.calculatePointerTarget(
      <any>targetRect,
      10,
      20,
      "middle",
      "center"
    )).toEqual({ left: NaN, top: NaN });
    expect(PopupUtils.calculatePointerTarget(
      <any>targetRect,
      10,
      10,
      "middle",
      "right"
    )).toEqual({ left: 60, top: 35 });

    expect(PopupUtils.calculatePointerTarget(
      <any>targetRect,
      10,
      10,
      "bottom",
      "left"
    )).toEqual({ left: 10, top: 35 });
    expect(PopupUtils.calculatePointerTarget(
      <any>targetRect,
      10,
      10,
      "bottom",
      "left",
      10,
      15
    ), "pointer target takes into account margin").toEqual({ left: -15, top: 35 });
    expect(PopupUtils.calculatePointerTarget(
      <any>targetRect,
      10,
      10,
      "bottom",
      "center"
    )).toEqual({ left: 35, top: 60 });
    expect(PopupUtils.calculatePointerTarget(
      <any>targetRect,
      10,
      10,
      "bottom",
      "center",
      10,
      15
    ), "pointer target takes into account margin").toEqual({ left: 25, top: 60 });
    expect(PopupUtils.calculatePointerTarget(
      <any>targetRect,
      10,
      10,
      "bottom",
      "right"
    )).toEqual({ left: 60, top: 35 });
  });

  test("Check calculatePosition with window size method", () => {
    let targetRect: any = {
      left: 50,
      top: 250,
      width: 50,
      height: 20,
      right: 100,
      bottom: 270,
    };
    let windowHeight = 300;
    let verticalPosition = PopupUtils.updateVerticalPosition(
      targetRect,
      100,
      "center",
      "bottom",
      windowHeight
    );
    expect(verticalPosition, "vertical position is changed to top cause doesn't fit in bottom").toEqual("top");
    targetRect.top = 50;
    targetRect.bottom = 70;
    verticalPosition = PopupUtils.updateVerticalPosition(
      targetRect,
      100,
      "center",
      "top",
      windowHeight
    );
    expect(verticalPosition, "vertical position is changed to bottom cause doesn't fit in top").toEqual("bottom");
    targetRect.top = 200;
    targetRect.bottom = 220;
    verticalPosition = PopupUtils.updateVerticalPosition(
      targetRect,
      300,
      "center",
      "top",
      windowHeight
    );
    expect(verticalPosition, "both directions do not fit: result top").toEqual("top");
    targetRect.top = 100;
    targetRect.bottom = 120;
    verticalPosition = PopupUtils.updateVerticalPosition(
      targetRect,
      300,
      "center",
      "top",
      windowHeight
    );
    expect(verticalPosition, "both directions do not fit: result bottom").toEqual("bottom");
    targetRect.top = 50;
    targetRect.bottom = 70;
    verticalPosition = PopupUtils.updateVerticalPosition(
      targetRect,
      60,
      "left",
      "top",
      windowHeight
    );
    expect(verticalPosition, "with pointer: top vertical position is not changed").toEqual("top");
    verticalPosition = PopupUtils.updateVerticalPosition(
      targetRect,
      100,
      "left",
      "top",
      windowHeight
    );
    expect(verticalPosition, "with pointer: top vertical position is changed to bottom").toEqual("bottom");

    targetRect.top = 250;
    targetRect.bottom = 270;
    verticalPosition = PopupUtils.updateVerticalPosition(
      targetRect,
      40,
      "left",
      "bottom",
      windowHeight
    );
    expect(verticalPosition, "with pointer: bottom vertical position is not changed").toEqual("bottom");
    verticalPosition = PopupUtils.updateVerticalPosition(
      targetRect,
      100,
      "left",
      "bottom",
      windowHeight
    );
    expect(verticalPosition, "with pointer: bottom vertical position is changed to top").toEqual("top");
    targetRect.top = 200;
    targetRect.bottom = 220;
    verticalPosition = PopupUtils.updateVerticalPosition(
      targetRect,
      300,
      "left",
      "top",
      windowHeight
    );
    expect(verticalPosition, "with pointer: both directions do not fit: result top").toEqual("top");
    targetRect.top = 100;
    targetRect.bottom = 120;
    verticalPosition = PopupUtils.updateVerticalPosition(
      targetRect,
      300,
      "left",
      "top",
      windowHeight
    );
    expect(verticalPosition, "with pointer: both directions do not fit: result bottom").toEqual("bottom");
  });

  test("Check calculatePosition with window size method", () => {
    let targetRect: any = {
      top: 50,
      left: 250,
      height: 50,
      width: 20,
      bottom: 100,
      right: 270,
    };
    let windowWidth = 300;
    let horizontalPosition = PopupUtils.updateHorizontalPosition(targetRect, 100, "right", windowWidth);
    expect(horizontalPosition, "horizontal position is changed to top cause doesn't fit in right").toEqual("left");

    horizontalPosition = PopupUtils.updateHorizontalPosition(targetRect, 25, "right", windowWidth);
    expect(horizontalPosition, "right horizontal position is not changed").toEqual("right");

    targetRect.left = 50;
    targetRect.right = 70;
    horizontalPosition = PopupUtils.updateHorizontalPosition(targetRect, 100, "left", windowWidth);
    expect(horizontalPosition, "horizontal position is changed to bottom cause doesn't fit in left").toEqual("right");

    horizontalPosition = PopupUtils.updateHorizontalPosition(targetRect, 40, "left", windowWidth);
    expect(horizontalPosition, "left horizontal position is not changed").toEqual("left");

    targetRect.left = 200;
    targetRect.right = 220;
    horizontalPosition = PopupUtils.updateHorizontalPosition(targetRect, 300, "left", windowWidth);
    expect(horizontalPosition, "both directions do not fit: result left").toEqual("left");

    targetRect.left = 100;
    targetRect.right = 120;
    horizontalPosition = PopupUtils.updateHorizontalPosition(targetRect, 300, "left", windowWidth);
    expect(horizontalPosition, "both directions do not fit: result right").toEqual("right");
  });

  test("Check getCorrectedVerticalDimensions if both directions do not fit", () => {
    let newVerticalDimensions = PopupUtils.getCorrectedVerticalDimensions(-20, 200, 300, "bottom");
    expect(newVerticalDimensions.height).toBe(180);
    expect(newVerticalDimensions.top).toBe(-0);

    newVerticalDimensions = PopupUtils.getCorrectedVerticalDimensions(150, 200, 300, "bottom");
    expect(newVerticalDimensions.height).toBe(150 - PopupUtils.bottomIndent);
    expect(newVerticalDimensions.top).toBe(150);

    newVerticalDimensions = PopupUtils.getCorrectedVerticalDimensions(150, 450, 300, "bottom");
    expect(newVerticalDimensions.height).toBe(150 - PopupUtils.bottomIndent);
    expect(newVerticalDimensions.top).toBe(150);

    newVerticalDimensions = PopupUtils.getCorrectedVerticalDimensions(10, 200, 300, "bottom");
    expect(newVerticalDimensions).toBeFalsy();

    newVerticalDimensions = PopupUtils.getCorrectedVerticalDimensions(10, 200, 300, "top");
    expect(newVerticalDimensions.height).toBe(200);
    expect(newVerticalDimensions.top).toBe(10);
  });

  test("Check getCorrectedVerticalDimensions if both directions do not fit and canShrink = false", () => {
    let newVerticalDimensions = PopupUtils.getCorrectedVerticalDimensions(-20, 200, 300, "bottom", false);
    expect(newVerticalDimensions.height).toBe(200);
    expect(newVerticalDimensions.top).toBe(-0);

    newVerticalDimensions = PopupUtils.getCorrectedVerticalDimensions(150, 200, 300, "bottom", false);
    expect(newVerticalDimensions.height).toBe(200);
    expect(newVerticalDimensions.top).toBe(100 - PopupUtils.bottomIndent);

    newVerticalDimensions = PopupUtils.getCorrectedVerticalDimensions(150, 450, 300, "bottom", false);
    expect(newVerticalDimensions.height).toBe(300 - PopupUtils.bottomIndent);
    expect(newVerticalDimensions.top).toBe(-0);

    newVerticalDimensions = PopupUtils.getCorrectedVerticalDimensions(10, 200, 300, "bottom", false);
    expect(newVerticalDimensions).toBeFalsy();

    newVerticalDimensions = PopupUtils.getCorrectedVerticalDimensions(10, 200, 300, "top", false);
    expect(newVerticalDimensions.height).toBe(200);
    expect(newVerticalDimensions.top).toBe(10);
  });

  test("Check updateHorizontalDimensions", () => {
    let newHorizontalDimensions = PopupUtils.updateHorizontalDimensions(-20, 200, 300, "center");
    expect(newHorizontalDimensions.width, "updateHorizontalDimensions - center - fitting left out - width").toBe(200);
    expect(newHorizontalDimensions.left, "updateHorizontalDimensions - center - fitting left out - left").toBe(0);

    newHorizontalDimensions = PopupUtils.updateHorizontalDimensions(-100, 300, 250, "center");
    expect(newHorizontalDimensions.width, "updateHorizontalDimensions - center - not-fitting left out - width").toBe(250);
    expect(newHorizontalDimensions.left, "updateHorizontalDimensions - center - not-fitting left out - left").toBe(0);

    newHorizontalDimensions = PopupUtils.updateHorizontalDimensions(100, 200, 250, "center");
    expect(newHorizontalDimensions.width, "updateHorizontalDimensions - center - fitting right out - width").toBe(200);
    expect(newHorizontalDimensions.left, "updateHorizontalDimensions - center - fitting right out - left").toBe(50);

    newHorizontalDimensions = PopupUtils.updateHorizontalDimensions(100, 300, 250, "center");
    expect(newHorizontalDimensions.width, "updateHorizontalDimensions - center - non-fitting right out - width").toBe(250);
    expect(newHorizontalDimensions.left, "updateHorizontalDimensions - center - non-fitting right out - left").toBe(0);

    newHorizontalDimensions = PopupUtils.updateHorizontalDimensions(-20, 200, 300, "left");
    expect(newHorizontalDimensions.width, "updateHorizontalDimensions - left - left out - width").toBe(200);
    expect(newHorizontalDimensions.left, "updateHorizontalDimensions - left - left out - left").toBe(0);

    newHorizontalDimensions = PopupUtils.updateHorizontalDimensions(100, 250, 300, "right");
    expect(newHorizontalDimensions.width, "updateHorizontalDimensions - right - right out - width").toBe(200);
    expect(newHorizontalDimensions.left, "updateHorizontalDimensions - right - right out - left").toBe(100);
  });
  test("Check updateHorizontalDimensions with margins positionMode is flex", () => {
    let newHorizontalDimensions = PopupUtils.updateHorizontalDimensions(100, 300, 250, "center", "flex", { left: 10, right: 15 });
    expect(newHorizontalDimensions.width, "updateHorizontalDimensions - center+flex - non-fitting right out - width").toBe(225);
    expect(newHorizontalDimensions.left, "updateHorizontalDimensions - center+flex - non-fitting right out - left").toBe(10);

    newHorizontalDimensions = PopupUtils.updateHorizontalDimensions(-20, 200, 300, "left", "flex", { left: 10, right: 15 });
    expect(newHorizontalDimensions.width, "updateHorizontalDimensions - left+flex - left out - width").toBe(200);
    expect(newHorizontalDimensions.left, "updateHorizontalDimensions - left+flex - left out - left").toBe(10);

    newHorizontalDimensions = PopupUtils.updateHorizontalDimensions(100, 250, 300, "right", "flex", { left: 10, right: 15 });
    expect(newHorizontalDimensions.width, "updateHorizontalDimensions - right+flex - right out - width").toBe(175);
    expect(newHorizontalDimensions.left, "updateHorizontalDimensions - right+flex - right out - left").toBe(100);
  });

  test("Check updateHorizontalDimensions positionMode is fixed", () => {
    let newHorizontalDimensions = PopupUtils.updateHorizontalDimensions(100, 300, 250, "center", "fixed", { left: 10, right: 15 });
    expect(newHorizontalDimensions.width, "updateHorizontalDimensions - center+fixed - non-fitting right out - width").toBe(125);
    expect(newHorizontalDimensions.left, "updateHorizontalDimensions - center+fixed - non-fitting right out - left").toBe(90);

    newHorizontalDimensions = PopupUtils.updateHorizontalDimensions(100, 300, 250, "center", "fixed");
    expect(newHorizontalDimensions.width, "updateHorizontalDimensions - center+fixed - without margin").toBe(150);
    expect(newHorizontalDimensions.left, "updateHorizontalDimensions - center+fixed - without margin").toBe(100);
  });

  test("PopupModel dropdown displayMode", () => {
    const model: PopupModel = new PopupModel("sv-list", {});
    const targetElement: HTMLElement = document.createElement("div");
    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;

    expect(viewModel.showFooter).toBe(false);
    expect(viewModel.styleClass).toBe("sv-popup--menu-popup sv-popup--show-pointer sv-popup--left");
    model.displayMode = "overlay";
    expect(viewModel.styleClass).toBe("sv-popup--menu-popup");

    viewModel.dispose();
    targetElement.remove();
  });

  test("PopupModel displayMode overlay and overlayDisplayMode", () => {
    const model: PopupModel = new PopupModel("sv-list", {});
    const targetElement: HTMLElement = document.createElement("div");
    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;

    expect(viewModel.showFooter).toBe(false);
    expect(model.overlayDisplayMode).toBe("auto");

    expect(viewModel.styleClass, "default").toBe("sv-popup--menu-popup sv-popup--show-pointer sv-popup--left");
    model.displayMode = "overlay";
    expect(viewModel.styleClass, "overlayDisplayMode auto").toBe("sv-popup--menu-popup");

    model.overlayDisplayMode = "dropdown-overlay";
    expect(viewModel.styleClass, "overlayDisplayMode dropdown-overlay").toBe("sv-popup--menu-phone");

    model.overlayDisplayMode = "tablet-dropdown-overlay";
    expect(viewModel.styleClass, "overlayDisplayMode tablet-dropdown-overlay").toBe("sv-popup--menu-tablet");

    model.overlayDisplayMode = "plain";
    expect(viewModel.styleClass, "overlayDisplayMode plain").toBe("sv-popup--menu-popup");

    model.overlayDisplayMode = "auto";
    expect(viewModel.styleClass, "overlayDisplayMode auto").toBe("sv-popup--menu-popup");

    viewModel.dispose();
    targetElement.remove();
  });

  test("PopupDropdownViewModel overlay follows the visual viewport", () => {
    const model: PopupModel = new PopupModel("sv-list", {}, { displayMode: "overlay" });
    const targetElement: HTMLElement = document.createElement("div");
    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    try {
      viewModel.initializePopupContainer();
      viewModel.container.innerHTML = popupTemplate;

      const visualViewport: any = new EventTarget();
      visualViewport.height = 800;
      visualViewport.offsetTop = 0;
      visualViewport.scale = 1;
      Object.defineProperty(window, "visualViewport", { configurable: true, value: visualViewport });

      const documentStyle = document.documentElement.style;
      viewModel.updateOnShowing();
      expect(documentStyle.getPropertyValue("--sv-popup-overlay-height")).toBe("800px");
      expect(documentStyle.getPropertyValue("--sv-popup-overlay-top")).toBe("0px");

      // the on-screen keyboard shrinks the visual viewport and shifts it within the layout viewport
      visualViewport.height = 400;
      visualViewport.offsetTop = 150;
      visualViewport.dispatchEvent(new Event("scroll"));
      expect(documentStyle.getPropertyValue("--sv-popup-overlay-height")).toBe("400px");
      expect(documentStyle.getPropertyValue("--sv-popup-overlay-top")).toBe("150px");
    } finally {
      viewModel.dispose();
      delete (<any>window).visualViewport;
      targetElement.remove();
    }
  });

  test("PopupDropdownViewModel is not closed by a scroll event dispatched by script", () => {
    vi.useFakeTimers();
    const model: PopupModel = new PopupModel("sv-list", {});
    const targetElement: HTMLElement = document.createElement("div");
    document.body.appendChild(targetElement);
    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    try {
      viewModel.initializePopupContainer();
      viewModel.container.innerHTML = popupTemplate;
      model.isVisible = true;
      viewModel.updateOnShowing();
      expect(model.isVisible, "the popup is open").toBe(true);

      // jsdom has no layout: the check's event goes to window, which the popup listens on
      activateLazyRenderingChecks(targetElement);
      vi.advanceTimersByTime(10);
      expect(model.isVisible, "the lazy rendering check does not close the popup").toBe(true);

      window.dispatchEvent(new CustomEvent("scroll"));
      expect(model.isVisible, "an untrusted scroll event does not close the popup").toBe(true);

      viewModel["scrollEventCallBack"]({ isTrusted: true, stopPropagation: () => {}, preventDefault: () => {} });
      expect(model.isVisible, "a scroll by the user closes the popup").toBe(false);
    } finally {
      vi.useRealTimers();
      viewModel.dispose();
      targetElement.remove();
    }
  });

  test("PopupDropdownViewModel moves with the page when updatePositionOnScroll is set", () => {
    vi.useFakeTimers();
    const model: PopupModel = new PopupModel("sv-list", {});
    model.shouldUpdatePositionOnScroll = () => true;
    const targetElement: HTMLElement = document.createElement("div");
    document.body.appendChild(targetElement);
    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    const updatePosition = vi.spyOn(viewModel, "updatePosition");
    try {
      viewModel.initializePopupContainer();
      viewModel.container.innerHTML = popupTemplate;
      model.isVisible = true;
      viewModel.updateOnShowing();
      updatePosition.mockClear();

      viewModel["scrollEventCallBack"]({ isTrusted: false, stopPropagation: () => {}, preventDefault: () => {} });
      viewModel["scrollEventCallBack"]({ isTrusted: true, stopPropagation: () => {}, preventDefault: () => {} });
      viewModel["scrollEventCallBack"]({ isTrusted: true, stopPropagation: () => {}, preventDefault: () => {} });
      expect(model.isVisible, "the popup stays open").toBe(true);
      expect(updatePosition, "the measure waits for the frame").not.toHaveBeenCalled();

      vi.advanceTimersByTime(0);
      expect(model.isVisible, "the frame does not close the popup").toBe(true);
      expect(updatePosition, "one frame measures once").toHaveBeenCalledTimes(1);
      expect(updatePosition).toHaveBeenCalledWith(true, false, true);
    } finally {
      vi.useRealTimers();
      viewModel.dispose();
      targetElement.remove();
    }
  });

  test("calculatePlacementPosition lines a popup on a side up with the target", () => {
    const calculate = (top: number, areaHeight: number = 700) =>
      PopupUtils.calculatePlacementPosition(new Rect(500, top, 40, 40), 300, 400, 1000, areaHeight, ["right"]).top;
    expect(calculate(300), "the middles").toBe(120);
    expect(calculate(180), "the middles, at the area top").toBe(0);
    expect(calculate(170), "no room for the middles: the top edges").toBe(170);
    expect(calculate(490), "no room for the middles: the bottom edges").toBe(130);
    expect(calculate(100, 450), "no room for any of them: as close to the middle as possible").toBe(0);
    expect(calculate(300, 450), "no room for any of them, at the area bottom").toBe(50);
  });

  test("calculatePlacementPosition shrinks a popup below or above the target before it opens on a side", () => {
    const order: Array<any> = ["bottom", "top", "right", "left"];
    const calculate = (top: number, minHeight?: number) =>
      PopupUtils.calculatePlacementPosition(new Rect(500, top, 40, 40), 300, 400, 1000, 600, order, "end", false, 12, 6, minHeight);
    expect(calculate(150), "not enough room below by 8px, the popup keeps its height").toEqual({ placement: "right", top: 150, left: 546 });
    expect(calculate(150, 280), "shrinks below").toEqual({ placement: "bottom", top: 196, left: 240, height: 392 });
    expect(calculate(410, 280), "shrinks above").toEqual({ placement: "top", top: 12, left: 240, height: 392 });
    expect(calculate(142, 280), "fits in full").toEqual({ placement: "bottom", top: 188, left: 240 });
    expect(calculate(280, 280), "less than the minimum below and above").toEqual({ placement: "right", top: 100, left: 546 });
  });

  test("PopupDropdownViewModel with placements keeps its side and top edge when its content changes", () => {
    const model: PopupModel = new PopupModel("sv-list", {});
    model.placements = ["bottom", "right", "left", "top"];
    model.placementAlign = "end";
    model.canShrink = false;
    const targetElement: HTMLElement = document.createElement("button");
    targetElement.style.position = "absolute";
    targetElement.style.top = "350px";
    targetElement.style.left = "500px";
    targetElement.style.width = "40px";
    targetElement.style.height = "40px";
    addElementIntoBody(targetElement);
    stubFromInlineStyle(targetElement);
    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    try {
      viewModel.initializePopupContainer();
      viewModel.container.innerHTML = popupTemplate;
      const popupContainer = getPopupContainer(viewModel.container);
      const scrollContent = popupContainer.querySelector(".sv-popup__scrolling-content") as HTMLElement;
      const setHeight = (height: number) => {
        stubElementLayout(popupContainer, { width: 300, height: height });
        stubElementLayout(scrollContent, { width: 300, height: height });
      };
      (<any>window).innerHeight = 700;
      (<any>window).innerWidth = 1000;
      setHeight(400);
      model.isVisible = true;
      const position = () => {
        viewModel.updatePosition(false, false);
        return [viewModel.popupDirection, viewModel.top, viewModel.left];
      };
      expect(position(), "no room below: on the right, the middles lined up").toEqual(["right", "170px", "540px"]);
      setHeight(300);
      expect(position(), "shorter content fits below, the popup stays").toEqual(["right", "170px", "540px"]);
      setHeight(100);
      expect(position(), "much shorter content stays next to the button").toEqual(["right", "290px", "540px"]);
      setHeight(400);
      expect(position(), "the first content again").toEqual(["right", "170px", "540px"]);

      model.isVisible = false;
      setHeight(300);
      model.isVisible = true;
      expect(position(), "a popup opened again chooses its side anew").toEqual(["bottom", "390px", "240px"]);
      setHeight(400);
      expect(position(), "taller content does not fit below: another side").toEqual(["right", "170px", "540px"]);
    } finally {
      viewModel.dispose();
      targetElement.remove();
    }
  });

  test("PopupDropdownViewModel closes when a scroll puts its top edge out of view", () => {
    const model: PopupModel = new PopupModel("sv-list", {});
    model.shouldUpdatePositionOnScroll = () => true;
    const targetElement: HTMLElement = document.createElement("button");
    targetElement.style.position = "absolute";
    targetElement.style.top = "100px";
    targetElement.style.left = "100px";
    targetElement.style.width = "120px";
    targetElement.style.height = "40px";
    addElementIntoBody(targetElement);
    stubFromInlineStyle(targetElement);
    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    try {
      viewModel.initializePopupContainer();
      viewModel.container.innerHTML = popupTemplate;
      const popupContainer = getPopupContainer(viewModel.container);
      popupContainer.style.width = "120px";
      popupContainer.style.height = "160px";
      stubElementLayout(popupContainer, { width: 120, height: 160 });
      const scrollContent = popupContainer.querySelector(".sv-popup__scrolling-content") as HTMLElement;
      stubElementLayout(scrollContent, { width: 120, height: 160 });
      (<any>window).innerHeight = 800;
      (<any>window).innerWidth = 800;
      model.isVisible = true;

      viewModel.updatePosition(false, false, true);
      expect(model.isVisible, "the list is still on screen").toBe(true);

      targetElement.style.top = "-80px";
      stubFromInlineStyle(targetElement);
      viewModel.updatePosition(false, false, true);
      expect(model.isVisible, "the top edge has left the view").toBe(false);
    } finally {
      viewModel.dispose();
      targetElement.remove();
    }
  });

  test("PopupDropdownViewModel opened upward closes only when its bottom edge leaves the view", () => {
    const model: PopupModel = new PopupModel("sv-list", {}, { verticalPosition: "top", horizontalPosition: "center" });
    model.shouldUpdatePositionOnScroll = () => true;
    const targetElement: HTMLElement = document.createElement("button");
    targetElement.style.position = "absolute";
    targetElement.style.left = "100px";
    targetElement.style.width = "120px";
    targetElement.style.height = "40px";
    targetElement.style.top = "200px";
    addElementIntoBody(targetElement);
    stubFromInlineStyle(targetElement);
    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    try {
      viewModel.initializePopupContainer();
      viewModel.container.innerHTML = popupTemplate;
      const popupContainer = getPopupContainer(viewModel.container);
      popupContainer.style.width = "120px";
      popupContainer.style.height = "350px";
      stubElementLayout(popupContainer, { width: 120, height: 350 });
      const scrollContent = popupContainer.querySelector(".sv-popup__scrolling-content") as HTMLElement;
      stubElementLayout(scrollContent, { width: 120, height: 350 });
      (<any>window).innerHeight = 400;
      (<any>window).innerWidth = 800;
      model.isVisible = true;

      viewModel.updatePosition(false, false, true);
      expect(model.isVisible, "the top edge is above the screen and the bottom edge is still in it").toBe(true);

      targetElement.style.top = "420px";
      stubFromInlineStyle(targetElement);
      viewModel.updatePosition(false, false, true);
      expect(model.isVisible, "the bottom edge has left the view").toBe(false);
    } finally {
      viewModel.dispose();
      targetElement.remove();
    }
  });

  test("PopupDropdownViewModel opened downward resizes at the bottom edge and closes at the top edge", () => {
    const model: PopupModel = new PopupModel("sv-list", {}, { verticalPosition: "bottom", horizontalPosition: "center" });
    model.shouldUpdatePositionOnScroll = () => true;
    const targetElement: HTMLElement = document.createElement("button");
    targetElement.style.position = "absolute";
    targetElement.style.top = "100px";
    targetElement.style.left = "100px";
    targetElement.style.width = "120px";
    targetElement.style.height = "40px";
    addElementIntoBody(targetElement);
    stubFromInlineStyle(targetElement);
    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    try {
      viewModel.initializePopupContainer();
      viewModel.container.innerHTML = popupTemplate;
      const popupContainer = getPopupContainer(viewModel.container);
      popupContainer.style.width = "120px";
      popupContainer.style.height = "200px";
      stubElementLayout(popupContainer, { width: 120, height: 200 });
      const scrollContent = popupContainer.querySelector(".sv-popup__scrolling-content") as HTMLElement;
      stubElementLayout(scrollContent, { width: 120, height: 200 });
      (<any>window).innerHeight = 800;
      (<any>window).innerWidth = 800;
      model.isVisible = true;

      viewModel.updatePosition(false, false);
      expect(model.isVisible, "the list fits below the input").toBe(true);
      expect(viewModel.popupDirection, "the list opened downward").toBe("bottom");

      // More room above than below: a scroll must shrink the list, not flip it upward.
      targetElement.style.top = "620px";
      stubFromInlineStyle(targetElement);
      viewModel.updatePosition(false, false, true);
      expect(model.isVisible, "the bottom edge is still resized into the screen").toBe(true);
      expect(viewModel.popupDirection, "the list stays below the input").toBe("bottom");
      expect(viewModel.height).toBe((800 - 16 - 660) + "px");
      expect(viewModel.top).toBe("660px");

      targetElement.style.top = "-80px";
      stubFromInlineStyle(targetElement);
      viewModel.updatePosition(false, false, true);
      expect(model.isVisible, "the top edge has left the screen").toBe(false);
    } finally {
      viewModel.dispose();
      targetElement.remove();
    }
  });

  test("PopupDropdownViewModel uses the scrolling page as the screen edge", () => {
    const model: PopupModel = new PopupModel("sv-list", {}, { verticalPosition: "bottom", horizontalPosition: "center" });
    model.shouldUpdatePositionOnScroll = () => true;
    const scroller = document.createElement("div");
    scroller.style.overflowY = "auto";
    scroller.getBoundingClientRect = () => ({
      x: 0, y: 100, left: 0, top: 100, width: 800, height: 500, right: 800, bottom: 600, toJSON() { return this; }
    } as DOMRect);
    Object.defineProperty(scroller, "clientHeight", { configurable: true, value: 500 });
    Object.defineProperty(scroller, "scrollHeight", { configurable: true, value: 2000 });
    const targetElement: HTMLElement = document.createElement("button");
    targetElement.style.position = "absolute";
    targetElement.style.top = "200px";
    targetElement.style.left = "100px";
    targetElement.style.width = "120px";
    targetElement.style.height = "40px";
    scroller.appendChild(targetElement);
    addElementIntoBody(scroller);
    stubFromInlineStyle(targetElement);
    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    try {
      viewModel.initializePopupContainer();
      viewModel.container.innerHTML = popupTemplate;
      const popupContainer = getPopupContainer(viewModel.container);
      popupContainer.style.width = "120px";
      popupContainer.style.height = "200px";
      stubElementLayout(popupContainer, { width: 120, height: 200 });
      const scrollContent = popupContainer.querySelector(".sv-popup__scrolling-content") as HTMLElement;
      stubElementLayout(scrollContent, { width: 120, height: 200 });
      (<any>window).innerHeight = 900;
      (<any>window).innerWidth = 800;
      model.isVisible = true;

      viewModel.updatePosition(false, false);
      expect(viewModel.popupDirection, "the list opened downward").toBe("bottom");
      // The window still has room, but the scrolling page ends at 600.
      targetElement.style.top = "520px";
      stubFromInlineStyle(targetElement);
      viewModel.updatePosition(false, false, true);
      expect(model.isVisible, "the list stays open inside the page").toBe(true);
      expect(viewModel.popupDirection).toBe("bottom");
      expect(viewModel.height).toBe((500 - 16 - 460) + "px");
      expect(viewModel.top).toBe("560px");

      targetElement.style.top = "40px";
      stubFromInlineStyle(targetElement);
      viewModel.updatePosition(false, false, true);
      expect(model.isVisible, "the top edge has left the scrolling page").toBe(false);
    } finally {
      viewModel.dispose();
      scroller.remove();
    }
  });

  test("PopupDropdownViewModel closes when the input leaves the window inside a taller positioning area", () => {
    const model: PopupModel = new PopupModel("sv-list", {}, { verticalPosition: "bottom", horizontalPosition: "center" });
    model.shouldUpdatePositionOnScroll = () => true;
    // The creator root is the positioning area. The page has scrolled, so the root starts above the window.
    const area = document.createElement("div");
    area.getBoundingClientRect = () => ({
      x: 0, y: -400, left: 0, top: -400, width: 800, height: 1200, right: 800, bottom: 800, toJSON() { return this; }
    } as DOMRect);
    model.getAreaCallback = () => area;
    const targetElement: HTMLElement = document.createElement("button");
    targetElement.style.position = "absolute";
    targetElement.style.top = "100px";
    targetElement.style.left = "100px";
    targetElement.style.width = "120px";
    targetElement.style.height = "40px";
    area.appendChild(targetElement);
    addElementIntoBody(area);
    stubFromInlineStyle(targetElement);
    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    try {
      viewModel.initializePopupContainer();
      viewModel.container.innerHTML = popupTemplate;
      const popupContainer = getPopupContainer(viewModel.container);
      popupContainer.style.width = "120px";
      popupContainer.style.height = "200px";
      stubElementLayout(popupContainer, { width: 120, height: 200 });
      const scrollContent = popupContainer.querySelector(".sv-popup__scrolling-content") as HTMLElement;
      stubElementLayout(scrollContent, { width: 120, height: 200 });
      (<any>window).innerHeight = 800;
      (<any>window).innerWidth = 800;
      model.isVisible = true;

      viewModel.updatePosition(false, false, true);
      expect(model.isVisible, "the input is still inside the window").toBe(true);
      expect(viewModel.popupDirection, "the list stays below the input").toBe("bottom");

      // Above the window, still inside the positioning area (it starts at -400).
      targetElement.style.top = "-80px";
      stubFromInlineStyle(targetElement);
      viewModel.updatePosition(false, false, true);
      expect(model.isVisible, "the input has left the window").toBe(false);
    } finally {
      viewModel.dispose();
      area.remove();
    }
  });

  test("PopupDropdownViewModel opened upward resizes at the top edge and closes at the bottom edge", () => {
    const model: PopupModel = new PopupModel("sv-list", {}, { verticalPosition: "top", horizontalPosition: "center" });
    model.shouldUpdatePositionOnScroll = () => true;
    const targetElement: HTMLElement = document.createElement("button");
    targetElement.style.position = "absolute";
    targetElement.style.left = "100px";
    targetElement.style.width = "120px";
    targetElement.style.height = "40px";
    targetElement.style.top = "400px";
    addElementIntoBody(targetElement);
    stubFromInlineStyle(targetElement);
    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    try {
      viewModel.initializePopupContainer();
      viewModel.container.innerHTML = popupTemplate;
      const popupContainer = getPopupContainer(viewModel.container);
      popupContainer.style.width = "120px";
      popupContainer.style.height = "200px";
      stubElementLayout(popupContainer, { width: 120, height: 200 });
      const scrollContent = popupContainer.querySelector(".sv-popup__scrolling-content") as HTMLElement;
      stubElementLayout(scrollContent, { width: 120, height: 200 });
      (<any>window).innerHeight = 800;
      (<any>window).innerWidth = 800;
      model.isVisible = true;

      viewModel.updatePosition(false, false);
      expect(model.isVisible, "the list fits above the input").toBe(true);
      expect(viewModel.popupDirection, "the list opened upward").toBe("top");

      targetElement.style.top = "80px";
      stubFromInlineStyle(targetElement);
      viewModel.updatePosition(false, false, true);
      expect(model.isVisible, "the top edge is resized back onto the screen").toBe(true);
      expect(viewModel.popupDirection, "the list stays above the input").toBe("top");
      expect(viewModel.height).toBe("80px");
      expect(viewModel.top).toBe("0px");

      targetElement.style.top = "900px";
      stubFromInlineStyle(targetElement);
      viewModel.updatePosition(false, false, true);
      expect(model.isVisible, "the bottom edge has left the screen").toBe(false);
    } finally {
      viewModel.dispose();
      targetElement.remove();
    }
  });

  test("PopupModel isModal displayMode", () => {
    const model: PopupModel = new PopupModel("sv-list", {});
    const targetElement: HTMLElement = document.createElement("div");
    model.isModal = true;
    const viewModel: PopupModalViewModel = createPopupViewModelTest(model, targetElement) as PopupModalViewModel;
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;

    expect(viewModel.styleClass).toBe("sv-popup--modal-popup");
    model.displayMode = "overlay";
    expect(viewModel.styleClass).toBe("sv-popup--modal-overlay");

    viewModel.dispose();
    targetElement.remove();
  });

  test("PopupModel and locale", () => {
    const model: PopupModel = new PopupModel("sv-list", {});
    const targetElement: HTMLElement = document.createElement("div");
    const viewModel: PopupModalViewModel = createPopupViewModelTest(model, targetElement) as PopupModalViewModel;
    viewModel.initializePopupContainer();
    expect(viewModel.getLocalizationString("modalApplyButtonText"), "en Apply text").toBe(englishStrings.modalApplyButtonText);
    viewModel.locale = "de";
    expect(viewModel.getLocalizationString("modalApplyButtonText"), "de Apply text").toBe(germanSurveyStrings.modalApplyButtonText);
    viewModel.dispose();
    targetElement.remove();
  });

  test("The close button's text is localized in the popup's locale", () => {
    surveyLocalization.currentLocale = "";
    const model: PopupModel = new PopupModel("sv-list", {}, { showCloseButton: true });
    const targetElement: HTMLElement = document.createElement("div");
    const viewModel: PopupBaseViewModel = createPopupViewModelTest(model, targetElement);
    const deModel: PopupModel = new PopupModel("sv-list", {}, { showCloseButton: true });
    deModel.locale = "de";
    const deViewModel: PopupBaseViewModel = createPopupViewModelTest(deModel, targetElement);
    expect(viewModel.closeButtonText, "en").toBe("Close");
    const deStrings: any = surveyLocalization.locales["de"];
    const oldDeText = deStrings.popupCloseButtonText;
    deStrings.popupCloseButtonText = "Schliessen";
    try {
      expect(deViewModel.closeButtonText, "de from the popup model").toBe("Schliessen");
      viewModel.locale = "de";
      expect(viewModel.closeButtonText, "de set on the view model").toBe("Schliessen");
    } finally {
      if (oldDeText === undefined) delete deStrings.popupCloseButtonText;
      else deStrings.popupCloseButtonText = oldDeText;
      viewModel.dispose();
      deViewModel.dispose();
      targetElement.remove();
    }
  });

  test("PopupModel top+center position calculate", () => {
    const model: PopupModel = new PopupModel("sv-list", {}, { verticalPosition: "top", horizontalPosition: "center", showPointer: true });
    const targetElement: HTMLElement = document.createElement("button");

    targetElement.style.position = "absolute";
    targetElement.style.top = "1000px";
    targetElement.style.left = "1000px";
    targetElement.style.width = "32px";
    targetElement.style.height = "24px";
    addElementIntoBody(targetElement);
    targetElement.parentElement.scrollTop = 0;
    targetElement.parentElement.scrollLeft = 0;
    stubFromInlineStyle(targetElement);

    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;
    let popupContainer = viewModel.container.querySelector(".sv-popup__container") as HTMLElement;
    popupContainer.style.width = "200px";
    popupContainer.style.height = "400px";
    popupContainer.style.margin = "8px";
    stubElementLayout(popupContainer, { width: 200, height: 400 });
    const scrollContent = popupContainer.querySelector(".sv-popup__scrolling-content") as HTMLElement;
    if (scrollContent) stubElementLayout(scrollContent, { width: 200, height: 400 });

    (<any>window).innerHeight = 2000;
    (<any>window).innerWidth = 2000;
    viewModel.updateOnShowing();
    expect(viewModel.left).toBe((1000 - 200 / 2 - 8 + 32 / 2) + "px");

    viewModel.dispose();
    targetElement.remove();
  });

  test("PopupModel top+left position calculate", () => {
    const model: PopupModel = new PopupModel("sv-list", {}, { verticalPosition: "top", horizontalPosition: "left", showPointer: true });
    const targetElement: HTMLElement = document.createElement("button");

    targetElement.style.position = "absolute";
    targetElement.style.top = "1000px";
    targetElement.style.left = "1000px";
    targetElement.style.width = "32px";
    targetElement.style.height = "24px";
    addElementIntoBody(targetElement);
    targetElement.parentElement.scrollTop = 0;
    targetElement.parentElement.scrollLeft = 0;
    stubFromInlineStyle(targetElement);

    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;
    let popupContainer = getPopupContainer(viewModel.container);
    popupContainer.style.width = "200px";
    popupContainer.style.height = "400px";
    popupContainer.style.margin = "8px";
    stubElementLayout(popupContainer, { width: 200, height: 400 });
    const scrollContent = popupContainer.querySelector(".sv-popup__scrolling-content") as HTMLElement;
    if (scrollContent) stubElementLayout(scrollContent, { width: 200, height: 400 });

    (<any>window).innerHeight = 2000;
    (<any>window).innerWidth = 2000;
    viewModel.updateOnShowing();
    expect(viewModel.pointerTarget.left).toBe("200px");

    viewModel.dispose();
    targetElement.remove();
  });

  test("Fixed PopupModel width calculate setWidthByTarget = false", () => {
    const model: PopupModel = new PopupModel("sv-list", {}, { verticalPosition: "bottom", horizontalPosition: "center", showPointer: true });
    model.positionMode = "fixed";
    model.setWidthByTarget = false;
    const targetElement: HTMLElement = document.createElement("button");

    targetElement.style.position = "absolute";
    targetElement.style.top = "130px";
    targetElement.style.left = "200px";
    targetElement.style.width = "560px";
    targetElement.style.height = "48px";
    addElementIntoBody(targetElement);
    targetElement.parentElement.scrollTop = 0;
    targetElement.parentElement.scrollLeft = 0;
    stubFromInlineStyle(targetElement);

    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;
    let popupContainer = getPopupContainer(viewModel.container);
    popupContainer.style.width = "700px";
    popupContainer.style.height = "400px";
    stubElementLayout(popupContainer, { width: 700, height: 400 });
    const scrollContent = popupContainer.querySelector(".sv-popup__scrolling-content") as HTMLElement;
    if (scrollContent) stubElementLayout(scrollContent, { width: 700, height: 400 });

    (<any>window).innerWidth = 1000;
    (<any>window).innerHeight = 800;
    model.toggleVisibility();
    viewModel.updateOnShowing();
    expect(viewModel.minWidth, "minWidth").toBe("auto");
    expect(viewModel.width, "width").toBe("auto");
    expect(viewModel.left, "left").toBe("200px");
    expect(viewModel.top, "top").toBe("178px");

    viewModel.dispose();
    targetElement.remove();
  });

  test("Fixed PopupModel width calculate if short content setWidthByTarget = false", () => {
    const model: PopupModel = new PopupModel("sv-list", {}, { verticalPosition: "bottom", horizontalPosition: "center", showPointer: true });
    model.positionMode = "fixed";
    model.setWidthByTarget = false;
    const targetElement: HTMLElement = document.createElement("button");

    targetElement.style.position = "absolute";
    targetElement.style.top = "130px";
    targetElement.style.left = "200px";
    targetElement.style.width = "560px";
    targetElement.style.height = "48px";
    addElementIntoBody(targetElement);
    targetElement.parentElement.scrollTop = 0;
    targetElement.parentElement.scrollLeft = 0;
    stubFromInlineStyle(targetElement);

    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;
    let popupContainer = getPopupContainer(viewModel.container);
    popupContainer.style.width = "200px";
    popupContainer.style.height = "400px";
    stubElementLayout(popupContainer, { width: 200, height: 400 });
    const scrollContent = popupContainer.querySelector(".sv-popup__scrolling-content") as HTMLElement;
    if (scrollContent) stubElementLayout(scrollContent, { width: 200, height: 400 });

    (<any>window).innerWidth = 1000;
    (<any>window).innerHeight = 800;
    model.toggleVisibility();
    viewModel.updateOnShowing();
    expect(viewModel.minWidth, "minWidth").toBe("auto");
    expect(viewModel.width, "width").toBe("auto");
    expect(viewModel.left, "left").toBe("200px");
    expect(viewModel.top, "top").toBe("178px");

    viewModel.dispose();
    targetElement.remove();
  });

  test("Fixed PopupModel width calculate and overflow content position calculate setWidthByTarget = false", () => {
    const model: PopupModel = new PopupModel("sv-list", {}, { verticalPosition: "bottom", horizontalPosition: "center", showPointer: true });
    model.positionMode = "fixed";
    model.setWidthByTarget = false;
    const targetElement: HTMLElement = document.createElement("button");

    targetElement.style.position = "absolute";
    targetElement.style.top = "130px";
    targetElement.style.left = "200px";
    targetElement.style.width = "560px";
    targetElement.style.height = "48px";
    addElementIntoBody(targetElement);
    targetElement.parentElement.scrollTop = 0;
    targetElement.parentElement.scrollLeft = 0;
    stubFromInlineStyle(targetElement);

    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;
    let popupContainer = getPopupContainer(viewModel.container);
    popupContainer.style.width = "1500px";
    popupContainer.style.height = "400px";
    stubElementLayout(popupContainer, { width: 1500, height: 400 });
    const scrollContent = popupContainer.querySelector(".sv-popup__scrolling-content") as HTMLElement;
    if (scrollContent) stubElementLayout(scrollContent, { width: 1500, height: 400 });

    (<any>window).innerWidth = 1000;
    (<any>window).innerHeight = 800;
    model.toggleVisibility();
    viewModel.updateOnShowing();
    expect(viewModel.minWidth, "minWidth").toBe("auto");
    expect(viewModel.width, "width").toBe("800px");
    expect(viewModel.left, "left").toBe("200px");
    expect(viewModel.top, "top").toBe("178px");

    viewModel.dispose();
    targetElement.remove();
  });

  test("Fixed PopupModel width calculate", () => {
    const model: PopupModel = new PopupModel("sv-list", {}, { verticalPosition: "bottom", horizontalPosition: "center", showPointer: true });
    model.positionMode = "fixed";
    model.setWidthByTarget = true;
    const targetElement: HTMLElement = document.createElement("button");

    targetElement.style.position = "absolute";
    targetElement.style.top = "130px";
    targetElement.style.left = "200px";
    targetElement.style.width = "560px";
    targetElement.style.height = "48px";
    addElementIntoBody(targetElement);
    targetElement.parentElement.scrollTop = 0;
    targetElement.parentElement.scrollLeft = 0;
    stubFromInlineStyle(targetElement);

    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;
    let popupContainer = getPopupContainer(viewModel.container);
    popupContainer.style.width = "700px";
    popupContainer.style.height = "400px";
    stubElementLayout(popupContainer, { width: 700, height: 400 });
    const scrollContent = popupContainer.querySelector(".sv-popup__scrolling-content") as HTMLElement;
    if (scrollContent) stubElementLayout(scrollContent, { width: 700, height: 400 });

    (<any>window).innerWidth = 1000;
    (<any>window).innerHeight = 800;
    model.toggleVisibility();
    viewModel.updateOnShowing();
    expect(viewModel.minWidth, "minWidth").toBe("560px");
    expect(viewModel.width, "width").toBe("560px");
    expect(viewModel.left, "left").toBe("200px");
    expect(viewModel.top, "top").toBe("178px");

    viewModel.dispose();
    targetElement.remove();
  });

  test("Fixed PopupModel width is taken from the width target and the vertical position stays on the input", () => {
    const model: PopupModel = new PopupModel("sv-list", {}, { verticalPosition: "bottom", horizontalPosition: "center", showPointer: true });
    model.positionMode = "fixed";
    model.setWidthByTarget = true;
    const targetElement: HTMLElement = document.createElement("button");
    const widthTarget: HTMLElement = document.createElement("div");

    targetElement.style.position = "absolute";
    targetElement.style.top = "130px";
    targetElement.style.left = "200px";
    targetElement.style.width = "120px";
    targetElement.style.height = "48px";
    widthTarget.style.position = "absolute";
    widthTarget.style.top = "120px";
    widthTarget.style.left = "40px";
    widthTarget.style.width = "560px";
    widthTarget.style.height = "80px";
    addElementIntoBody(targetElement);
    addElementIntoBody(widthTarget);
    stubFromInlineStyle(targetElement);
    stubFromInlineStyle(widthTarget);

    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    model.getWidthTargetCallback = () => widthTarget;
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;
    let popupContainer = getPopupContainer(viewModel.container);
    popupContainer.style.width = "120px";
    popupContainer.style.height = "400px";
    stubElementLayout(popupContainer, { width: 120, height: 400 });
    const scrollContent = popupContainer.querySelector(".sv-popup__scrolling-content") as HTMLElement;
    if (scrollContent) stubElementLayout(scrollContent, { width: 120, height: 400 });

    (<any>window).innerWidth = 1000;
    (<any>window).innerHeight = 800;
    model.toggleVisibility();
    viewModel.updateOnShowing();
    expect(viewModel.minWidth, "minWidth").toBe("560px");
    expect(viewModel.width, "width").toBe("560px");
    expect(viewModel.left, "left").toBe("40px");
    expect(viewModel.top, "top").toBe("178px");

    viewModel.dispose();
    targetElement.remove();
    widthTarget.remove();
  });

  test("Popup width falls back to the input when the width target is missing or has no width", () => {
    const model: PopupModel = new PopupModel("sv-list", {}, { verticalPosition: "bottom", horizontalPosition: "center", showPointer: true });
    model.positionMode = "fixed";
    model.setWidthByTarget = true;
    const targetElement: HTMLElement = document.createElement("button");
    const widthTarget: HTMLElement = document.createElement("div");

    targetElement.style.position = "absolute";
    targetElement.style.top = "130px";
    targetElement.style.left = "200px";
    targetElement.style.width = "120px";
    targetElement.style.height = "48px";
    widthTarget.style.position = "absolute";
    widthTarget.style.left = "40px";
    widthTarget.style.width = "0px";
    widthTarget.style.height = "80px";
    addElementIntoBody(targetElement);
    addElementIntoBody(widthTarget);
    stubFromInlineStyle(targetElement);
    stubFromInlineStyle(widthTarget);

    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    model.getWidthTargetCallback = () => undefined;
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;
    let popupContainer = getPopupContainer(viewModel.container);
    popupContainer.style.width = "700px";
    popupContainer.style.height = "400px";
    stubElementLayout(popupContainer, { width: 700, height: 400 });
    const scrollContent = popupContainer.querySelector(".sv-popup__scrolling-content") as HTMLElement;
    if (scrollContent) stubElementLayout(scrollContent, { width: 700, height: 400 });

    (<any>window).innerWidth = 1000;
    (<any>window).innerHeight = 800;
    model.toggleVisibility();
    viewModel.updateOnShowing();
    expect(viewModel.minWidth, "missing target minWidth").toBe("120px");
    expect(viewModel.width, "missing target width").toBe("120px");
    expect(viewModel.left, "missing target left").toBe("200px");

    model.getWidthTargetCallback = () => widthTarget;
    viewModel.updateOnShowing();
    expect(viewModel.minWidth, "zero width minWidth").toBe("120px");
    expect(viewModel.width, "zero width width").toBe("120px");
    expect(viewModel.left, "zero width left").toBe("200px");

    viewModel.dispose();
    targetElement.remove();
    widthTarget.remove();
  });

  test("Popup width ignores the width target when setWidthByTarget is false", () => {
    const model: PopupModel = new PopupModel("sv-list", {}, { verticalPosition: "bottom", horizontalPosition: "center", showPointer: true });
    model.positionMode = "fixed";
    model.setWidthByTarget = false;
    const targetElement: HTMLElement = document.createElement("button");
    const widthTarget: HTMLElement = document.createElement("div");

    targetElement.style.position = "absolute";
    targetElement.style.top = "130px";
    targetElement.style.left = "200px";
    targetElement.style.width = "120px";
    targetElement.style.height = "48px";
    widthTarget.style.position = "absolute";
    widthTarget.style.left = "40px";
    widthTarget.style.width = "560px";
    widthTarget.style.height = "80px";
    addElementIntoBody(targetElement);
    addElementIntoBody(widthTarget);
    stubFromInlineStyle(targetElement);
    stubFromInlineStyle(widthTarget);

    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    const widthTargetCallback = vi.fn(() => widthTarget);
    model.getWidthTargetCallback = widthTargetCallback;
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;
    let popupContainer = getPopupContainer(viewModel.container);
    popupContainer.style.width = "1500px";
    popupContainer.style.height = "400px";
    stubElementLayout(popupContainer, { width: 1500, height: 400 });
    const scrollContent = popupContainer.querySelector(".sv-popup__scrolling-content") as HTMLElement;
    if (scrollContent) stubElementLayout(scrollContent, { width: 1500, height: 400 });

    (<any>window).innerWidth = 1000;
    (<any>window).innerHeight = 800;
    model.toggleVisibility();
    viewModel.updateOnShowing();
    expect(widthTargetCallback, "callback is not used").not.toHaveBeenCalled();
    expect(viewModel.minWidth, "minWidth").toBe("auto");
    expect(viewModel.width, "width").toBe("800px");
    expect(viewModel.left, "left").toBe("200px");

    viewModel.dispose();
    targetElement.remove();
    widthTarget.remove();
  });

  test("Fixed PopupModel width calculate if short content", () => {
    const model: PopupModel = new PopupModel("sv-list", {}, { verticalPosition: "bottom", horizontalPosition: "center", showPointer: true });
    model.positionMode = "fixed";
    model.setWidthByTarget = true;
    const targetElement: HTMLElement = document.createElement("button");

    targetElement.style.position = "absolute";
    targetElement.style.top = "130px";
    targetElement.style.left = "200px";
    targetElement.style.width = "560px";
    targetElement.style.height = "48px";
    addElementIntoBody(targetElement);
    targetElement.parentElement.scrollTop = 0;
    targetElement.parentElement.scrollLeft = 0;
    stubFromInlineStyle(targetElement);

    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;
    let popupContainer = getPopupContainer(viewModel.container);
    popupContainer.style.width = "200px";
    popupContainer.style.height = "400px";
    stubElementLayout(popupContainer, { width: 200, height: 400 });
    const scrollContent = popupContainer.querySelector(".sv-popup__scrolling-content") as HTMLElement;
    if (scrollContent) stubElementLayout(scrollContent, { width: 200, height: 400 });

    (<any>window).innerWidth = 1000;
    (<any>window).innerHeight = 800;
    model.toggleVisibility();
    viewModel.updateOnShowing();
    expect(viewModel.minWidth, "minWidth").toBe("560px");
    expect(viewModel.width, "width").toBe("560px");
    expect(viewModel.left, "left").toBe("200px");
    expect(viewModel.top, "top").toBe("178px");

    viewModel.dispose();
    targetElement.remove();
  });

  test("Fixed PopupModel width calculate and overflow content position calculate", () => {
    const model: PopupModel = new PopupModel("sv-list", {}, { verticalPosition: "bottom", horizontalPosition: "center", showPointer: true });
    model.positionMode = "fixed";
    model.setWidthByTarget = true;
    const targetElement: HTMLElement = document.createElement("button");

    targetElement.style.position = "absolute";
    targetElement.style.top = "130px";
    targetElement.style.left = "200px";
    targetElement.style.width = "560px";
    targetElement.style.height = "48px";
    addElementIntoBody(targetElement);
    targetElement.parentElement.scrollTop = 0;
    targetElement.parentElement.scrollLeft = 0;
    stubFromInlineStyle(targetElement);

    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;
    let popupContainer = getPopupContainer(viewModel.container);
    popupContainer.style.width = "1500px";
    popupContainer.style.height = "400px";
    stubElementLayout(popupContainer, { width: 1500, height: 400 });
    const scrollContent = popupContainer.querySelector(".sv-popup__scrolling-content") as HTMLElement;
    if (scrollContent) stubElementLayout(scrollContent, { width: 1500, height: 400 });

    (<any>window).innerWidth = 1000;
    (<any>window).innerHeight = 800;
    model.toggleVisibility();
    viewModel.updateOnShowing();
    expect(viewModel.minWidth, "minWidth").toBe("560px");
    expect(viewModel.width, "width").toBe("560px");
    expect(viewModel.left, "left").toBe("200px");
    expect(viewModel.top, "top").toBe("178px");

    viewModel.dispose();
    targetElement.remove();
  });

  test("PopupViewModel updateOnHiding", () => {
    const model: PopupModel = new PopupModel("sv-list", {}, { verticalPosition: "bottom", horizontalPosition: "center", showPointer: true });
    model.positionMode = "fixed";
    const targetElement: HTMLElement = document.createElement("button");

    targetElement.style.position = "absolute";
    targetElement.style.top = "130px";
    targetElement.style.left = "200px";
    targetElement.style.width = "560px";
    targetElement.style.height = "48px";
    addElementIntoBody(targetElement);
    targetElement.parentElement.scrollTop = 0;
    targetElement.parentElement.scrollLeft = 0;
    stubFromInlineStyle(targetElement);

    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;
    let popupContainer = viewModel.container.querySelector(".sv-popup__container") as HTMLElement;
    popupContainer.style.width = "550px";
    popupContainer.style.height = "400px";
    stubElementLayout(popupContainer, { width: 550, height: 400 });
    const scrollContent = popupContainer.querySelector(".sv-popup__scrolling-content") as HTMLElement;
    if (scrollContent) stubElementLayout(scrollContent, { width: 550, height: 400 });

    expect(viewModel.isVisible).toBe(false);
    expect(viewModel.top).toBe("0px");
    expect(viewModel.left).toBe("0px");
    expect(viewModel.height).toBe("auto");
    expect(viewModel.width).toBe("auto");

    let trace: string = "";
    model.onHide = () => {
      trace += "->onHide";
    };
    model.onShow = () => {
      trace += "->onShow";
    };

    model.toggleVisibility();
    (<any>window).innerWidth = 600;
    (<any>window).innerHeight = 400;
    viewModel.updateOnShowing();

    expect(trace).toBe("->onShow");
    expect(viewModel.isVisible).toBe(true);
    expect(viewModel.top, "onShow top").not.toBe("0px");
    expect(viewModel.left, "onShow left").not.toBe("0px");
    expect(viewModel.height, "onShow height").not.toBe("auto");
    expect(viewModel.width, "onShow width").not.toBe("auto");
    trace = "";

    model.toggleVisibility();
    expect(trace).toBe("->onHide");
    expect(viewModel.isVisible).toBe(false);
    expect(viewModel.top, "onHide top").toBe("0px");
    expect(viewModel.left, "onHide left").toBe("0px");
    expect(viewModel.height, "onHide height").toBe("auto");
    expect(viewModel.width, "onHide width").toBe("auto");

    viewModel.dispose();
    targetElement.remove();
  });

  test("PopupViewModel updateOnHiding displayMode = overlay", () => {
    const model: PopupModel = new PopupModel("sv-list", {}, { verticalPosition: "bottom", horizontalPosition: "center", showPointer: true });
    const targetElement: HTMLElement = document.createElement("button");

    targetElement.style.position = "absolute";
    targetElement.style.top = "130px";
    targetElement.style.left = "200px";
    targetElement.style.width = "560px";
    targetElement.style.height = "48px";
    addElementIntoBody(targetElement);
    targetElement.parentElement.scrollTop = 0;
    targetElement.parentElement.scrollLeft = 0;

    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;
    let popupContainer = getPopupContainer(viewModel.container);
    popupContainer.style.width = "550px";
    popupContainer.style.height = "400px";

    model.displayMode = "overlay";
    expect(viewModel.styleClass).toBe("sv-popup--menu-popup");

    expect(viewModel.isVisible).toBe(false);
    expect(viewModel.top).toBe("0px");
    expect(viewModel.left).toBe("0px");
    expect(viewModel.height).toBe("auto");
    expect(viewModel.width).toBe("auto");

    let trace: string = "";
    model.onHide = () => {
      trace += "->onHide";
    };
    model.onShow = () => {
      trace += "->onShow";
    };

    model.toggleVisibility();
    (<any>window).innerWidth = 600;
    (<any>window).innerHeight = 400;
    viewModel.updateOnShowing();

    expect(trace).toBe("->onShow");
    expect(viewModel.isVisible).toBe(true);
    expect(viewModel.top, "onShow top").toBe("");
    expect(viewModel.left, "onShow left").toBe("");
    expect(viewModel.height, "onShow height").toBe("");
    expect(viewModel.width, "onShow width").toBe("");
    trace = "";

    model.toggleVisibility();
    expect(trace).toBe("->onHide");
    expect(viewModel.isVisible).toBe(false);
    expect(viewModel.top, "onHide top").toBe("0px");
    expect(viewModel.left, "onHide left").toBe("0px");
    expect(viewModel.height, "onHide height").toBe("auto");
    expect(viewModel.width, "onHide width").toBe("auto");

    viewModel.dispose();
    targetElement.remove();
  });

  test("Check that modal popup prevents scroll outside", () => {
    let eventLog = "";
    let subscribeLog = "";
    const wrapEvent = (event) => {
      event.preventDefault = () => {
        eventLog += "->prevented";
      };
    };
    const wrapContainer = (element) => {
      const oldAddEventListener = element.addEventListener;
      // The wheel listener only: the modal listens to keydown too.
      element.addEventListener = function (name, callback, options) {
        oldAddEventListener.call(element, name, callback, options);
        if (name === "wheel") subscribeLog += "->subscribed";
      };
      const oldRemoveEventListener = element.removeEventListener;
      element.removeEventListener = function (name, callback, options) {
        oldRemoveEventListener.call(element, name, callback, options);
        if (name === "wheel") subscribeLog += "->unsubscribed";
      };
    };

    const model: PopupModel = new PopupModel("sv-list", {});
    model.isModal = true;
    const viewModel: PopupModalViewModel = createPopupViewModel(model) as PopupModalViewModel;

    const container = document.createElement("div");
    container.innerHTML = `<div style="height: 200px; overflow: auto;">
    <div style="height: 400px;"></div>
  </div>`;
    wrapContainer(container);
    addElementIntoBody(container);
    // jsdom does not perform layout: stub offsetHeight/scrollHeight on the
    // overflow:auto wrapper, and provide a settable scrollTop, so the
    // production preventScrollOuside() can detect inner scrollability.
    const scrollWrapper = container.children[0] as HTMLElement;
    // jsdom does not expand the `overflow` shorthand into overflowY in
    // getComputedStyle; set it explicitly so the production preventScrollOuside()
    // recognizes the wrapper as scrollable.
    scrollWrapper.style.overflowY = "auto";
    Object.defineProperty(scrollWrapper, "offsetHeight", { configurable: true, value: 200 });
    Object.defineProperty(scrollWrapper, "clientHeight", { configurable: true, value: 200 });
    Object.defineProperty(scrollWrapper, "scrollHeight", { configurable: true, value: 400 });
    let __scrollTop = 0;
    Object.defineProperty(scrollWrapper, "scrollTop", { configurable: true, get: () => __scrollTop, set: (v: number) => { __scrollTop = v; } });
    scrollWrapper.scrollTo = ((x: number, y: number) => { __scrollTop = y; }) as any;
    viewModel.setComponentElement(container);
    model.isVisible = true;
    viewModel.updateOnShowing();
    expect(subscribeLog).toBe("->subscribed");

    let event = new WheelEvent("wheel", { deltaY: 20, cancelable: true });
    wrapEvent(event);
    container.dispatchEvent(event);
    expect(eventLog, "prevented scroll when not scrolling inside").toBe("->prevented");

    eventLog = "";
    event = new WheelEvent("wheel", { deltaY: 20, bubbles: true, cancelable: true });
    wrapEvent(event);
    container.children[0].children[0].dispatchEvent(event);
    expect(eventLog, "scroll inside (not prevented)").toBe("");

    eventLog = "";
    event = new WheelEvent("wheel", { deltaY: -20, bubbles: true, cancelable: true });
    wrapEvent(event);
    container.children[0].scrollTo(0, 20);
    container.children[0].children[0].dispatchEvent(event);
    expect(eventLog, "scroll inside (not prevented)").toBe("");

    eventLog = "";
    event = new WheelEvent("wheel", { deltaY: 20, bubbles: true, cancelable: true });
    wrapEvent(event);
    container.children[0].scrollTo(0, 150);
    container.children[0].children[0].dispatchEvent(event);
    expect(eventLog, "scroll inside (not prevented)").toBe("");

    eventLog = "";
    event = new WheelEvent("wheel", { deltaY: -20, bubbles: true, cancelable: true });
    wrapEvent(event);
    container.children[0].scrollTo(0, 0);
    container.children[0].children[0].dispatchEvent(event);
    expect(eventLog, "overscroll inside (prevented)").toBe("->prevented");

    eventLog = "";
    event = new WheelEvent("wheel", { deltaY: 20, bubbles: true, cancelable: true });
    wrapEvent(event);
    container.children[0].scrollTo(0, 200);
    container.children[0].children[0].dispatchEvent(event);
    expect(eventLog, "overscroll inside (prevented)").toBe("->prevented");

    model.toggleVisibility();
    expect(subscribeLog).toBe("->subscribed->unsubscribed");

    container.remove();
  });
  test("PopupModel into modal window with translate/transform", () => {
    const model: PopupModel = new PopupModel("sv-list", {}, { verticalPosition: "top", horizontalPosition: "center" });
    const targetElement: HTMLElement = document.createElement("button");

    targetElement.style.position = "absolute";
    targetElement.style.top = "350px";
    targetElement.style.left = "250px";
    targetElement.style.width = "32px";
    targetElement.style.height = "24px";
    addElementIntoBody(targetElement);
    targetElement.parentElement.scrollTop = 0;
    targetElement.parentElement.scrollLeft = 0;
    stubFromInlineStyle(targetElement);

    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;

    let popupContainer = viewModel.container.querySelector(".sv-popup__container") as HTMLElement;
    popupContainer.style.width = "200px";
    popupContainer.style.height = "400px";
    stubElementLayout(popupContainer, { width: 200, height: 400 });
    const scrollContent = popupContainer.querySelector(".sv-popup__scrolling-content") as HTMLElement;
    if (scrollContent) stubElementLayout(scrollContent, { width: 200, height: 400 });

    let fixedPopupContainer = viewModel.container.querySelector(".sv-popup") as HTMLElement;
    fixedPopupContainer.getBoundingClientRect = () => {
      return <DOMRect>{ "x": 100, "y": 200, "width": 1920, "height": 0, "top": 200, "right": 2097, "bottom": 200, "left": 100 };
    };

    (<any>window).innerHeight = 2000;
    (<any>window).innerWidth = 2000;
    viewModel.updateOnShowing();
    expect(viewModel.top, "top").toBe(174 + "px");
    expect(viewModel.left, "left").toBe(66 + "px");

    viewModel.dispose();
    targetElement.remove();
  });

  class TestAnimation extends AnimationUtils {
    public logger: { log: string };
    public passedEnterClass: string;
    public passedLeaveClass: string;
    public onEnter(options: PopupBaseViewModel): void {
      this.logger.log += "->onEnter";
      this.passedEnterClass = options.getEnterOptions().cssClass;
    }
    public onLeave(options: PopupBaseViewModel, callback: () => void): void {
      this.logger.log += "->onLeave";
      this.passedLeaveClass = options.getLeaveOptions().cssClass;
      callback();
    }
  }

  class TestAnimationPopupViewModel extends PopupBaseViewModel {
    constructor(model: PopupModel) {
      super(model);
      this["visibilityAnimation"]["animation"] = new TestAnimation();
    }
    public set logger(logger: { log: string }) {
      (this["visibilityAnimation"]["animation"] as any).logger = logger;
    }
    public getAnimation() {
      return this["visibilityAnimation"]["animation"] as TestAnimation;
    }
  }

  test("PopupViewModel: check animation's onEnter, onLeave are called correctly", () => {
    const logger = { log: "" };
    settings.animationEnabled = true;
    const oldQueueMicrotask = window.queueMicrotask;
    window.queueMicrotask = (cb) => cb();
    try {
      const model: PopupModel = new PopupModel("sv-list", {}, { verticalPosition: "top", horizontalPosition: "center" });
      model.onVisibilityChanged.add((_: PopupModel, options: { isVisible: boolean }) => {
        logger.log += `->model:isVisible:${options.isVisible}`;
      });
      const viewModel: TestAnimationPopupViewModel = new TestAnimationPopupViewModel(model);
      viewModel.setComponentElement(document.createElement("div"));
      viewModel.logger = logger;
      viewModel.initializePopupContainer();
      viewModel.container.innerHTML = popupTemplate;
      viewModel.onVisibilityChanged.add((_: PopupBaseViewModel, options: { isVisible: boolean }) => {
        logger.log += `->viewModel:isVisible:${options.isVisible}`;
      });
      viewModel.enableOnElementRerenderedEvent();
      model.isVisible = true;
      viewModel.afterRerender();
      expect(logger.log, "correct order of updates when entering").toBe("->model:isVisible:true->viewModel:isVisible:true->onEnter");
      expect(viewModel.getAnimation().passedEnterClass, "correct css classes passed to animation's onEnter").toEqual("sv-popup--enter");
      logger.log = "";
      model.isVisible = false;
      expect(logger.log, "correct order of updates when leaving").toBe("->model:isVisible:false->onLeave->viewModel:isVisible:false");
      expect(viewModel.getAnimation().passedLeaveClass, "correct css classes passed to animation's onLeave").toEqual("sv-popup--leave");
    } finally {
      settings.animationEnabled = false;
      window.queueMicrotask = oldQueueMicrotask;
    }
  });

  test("PopupViewModel: check popupViewModel without container is working correctly", () => {
    const logger = { log: "" };
    const model: PopupModel = new PopupModel("sv-list", {}, { verticalPosition: "top", horizontalPosition: "center" });
    model.onVisibilityChanged.add((_: PopupModel, options: { isVisible: boolean }) => {
      logger.log += `->model:isVisible:${options.isVisible}`;
    });
    const viewModel: PopupDropdownViewModel = new PopupDropdownViewModel(model);
    try {
      viewModel.initializePopupContainer();
      viewModel.onVisibilityChanged.add((_: PopupBaseViewModel, options: { isVisible: boolean }) => {
        logger.log += `->viewModel:isVisible:${options.isVisible}`;
      });
      model.isVisible = true;
      expect(logger.log, "correct order of updates when entering without animation").toBe("->model:isVisible:true->viewModel:isVisible:true");
      logger.log = "";
      model.isVisible = false;
      expect(logger.log, "correct order of updates when leaving without animation").toBe("->model:isVisible:false->viewModel:isVisible:false");
    } finally {
      viewModel.dispose();
    }
  });

  test("PopupViewModel: check popupViewModel is working correctly when shouldRunAnimation is false", () => {
    const logger = { log: "" };
    const model: PopupModel = new PopupModel("sv-list", {}, { verticalPosition: "top", horizontalPosition: "center" });
    model.onVisibilityChanged.add((_: PopupModel, options: { isVisible: boolean }) => {
      logger.log += `->model:isVisible:${options.isVisible}`;
    });
    const viewModel: TestAnimationPopupViewModel = new TestAnimationPopupViewModel(model);
    viewModel.setComponentElement(document.createElement("div"));
    viewModel.logger = logger;
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = popupTemplate;
    viewModel.onVisibilityChanged.add((_: PopupBaseViewModel, options: { isVisible: boolean }) => {
      logger.log += `->viewModel:isVisible:${options.isVisible}`;
    });
    model.isVisible = true;
    expect(logger.log, "correct order of updates when entering without animation").toBe("->model:isVisible:true->viewModel:isVisible:true");
    logger.log = "";
    model.isVisible = false;
    expect(logger.log, "correct order of updates when leaving without animation").toBe("->model:isVisible:false->viewModel:isVisible:false");
  });

  test("PopupViewModel: check getShouldRunAnimation method", () => {
    settings.animationEnabled = true;
    const model: PopupModel = new PopupModel("sv-list", {}, { verticalPosition: "top", horizontalPosition: "center" });
    const viewModel: TestAnimationPopupViewModel = new TestAnimationPopupViewModel(model);
    expect(viewModel.isAnimationEnabled()).toBeTruthy();
    model.displayMode = "overlay";
    expect(viewModel.isAnimationEnabled()).toBeFalsy();
    settings.animationEnabled = false;
  });

  test("Check the sequence of method calls", () => {
    vi.useFakeTimers();
    settings.animationEnabled = true;
    const animationTimeOut = 1;
    const oldQueueMicrotask = window.queueMicrotask;
    window.queueMicrotask = (callback) => { setTimeout(() => callback(), animationTimeOut); };

    const originalRefresh = ListModel.prototype["refresh"];
    try {
      let log = "";
      const items: Array<Action> = [new Action({ id: "test", action: () => { } })];
      const listModel = new ListModel(items, () => { model.isVisible = false; }, true);

      ListModel.prototype["refresh"] = function () {
        log += "listModel.refresh->";
        originalRefresh.call(this);
      };

      const popupOptions = {
        onShow: () => { log += "onShow:(viewModel.isVisible == " + viewModel.isVisible.toString() + ")->"; },
        onHide: () => { log += "onHide:(viewModel.isVisible == " + viewModel.isVisible.toString() + ")"; },
        onCancel: () => { log += "onCancel->"; },
        onDispose: () => { log += "onDispose"; }
      };
      const model: PopupModel = new PopupModel("sv-list", { model: listModel }, popupOptions);
      const viewModel: TestAnimationPopupViewModel = new TestAnimationPopupViewModel(model);
      viewModel.logger = { log: "" };
      viewModel.onVisibilityChanged.add((_: PopupBaseViewModel, options: { isVisible: boolean }) => {
        log += "onVisibilityChanged:(viewModel.isVisible == " + options.isVisible + ")->";
      });
      expect(log).toBe("");

      model.isVisible = true;
      vi.advanceTimersByTime(animationTimeOut + 1);
      expect(log, "popup show").toBe("onShow:(viewModel.isVisible == false)->onVisibilityChanged:(viewModel.isVisible == true)->");

      log = "";
      model.isVisible = false;
      vi.advanceTimersByTime(animationTimeOut + 1);
      expect(log, "popup hide").toBe("onVisibilityChanged:(viewModel.isVisible == false)->listModel.refresh->onHide:(viewModel.isVisible == false)");

      model.isVisible = true;
      vi.advanceTimersByTime(animationTimeOut + 1);
      log = "";
      listModel.onItemClick(items[0]);
      vi.advanceTimersByTime(animationTimeOut + 1);
      expect(log, "item click").toBe("onVisibilityChanged:(viewModel.isVisible == false)->listModel.refresh->onHide:(viewModel.isVisible == false)");

      model.isVisible = true;
      vi.advanceTimersByTime(animationTimeOut + 1);
      log = "";
      viewModel.cancel();
      vi.advanceTimersByTime(animationTimeOut + 1);
      expect(log, "click cancel").toBe("onCancel->onVisibilityChanged:(viewModel.isVisible == false)->listModel.refresh->onHide:(viewModel.isVisible == false)");

      log = "";
      model.dispose();
      expect(log).toBe("onDispose");
    } finally {
      ListModel.prototype["refresh"] = originalRefresh;
      settings.animationEnabled = false;
      window.queueMicrotask = oldQueueMicrotask;
      vi.useRealTimers();
    }
  });
  test("PopupModel recalculatePositionAfterRender: once the content is rendered, only while the popup is shown", () => {
    vi.useFakeTimers();
    try {
      const model = new PopupModel("sv-list", {});
      const log: Array<boolean> = [];
      model.onRecalculatePosition.add((_, options: { isResetHeight: boolean }) => log.push(options.isResetHeight));
      model.show();
      model.recalculatePositionAfterRender(true);
      expect(log, "#1: not before the renderer has caught up").toEqual([]);
      vi.advanceTimersByTime(10);
      expect(log, "#2").toEqual([true]);
      model.recalculatePositionAfterRender(false);
      model.hide();
      vi.advanceTimersByTime(10);
      expect(log, "#3: hidden meanwhile").toEqual([true]);
      model.show();
      model.recalculatePositionAfterRender(false);
      model.dispose();
      vi.advanceTimersByTime(10);
      expect(log, "#4: disposed meanwhile").toEqual([true]);
    } finally {
      vi.useRealTimers();
    }
  });
  test("A shown popup positions itself and focuses its first input", () => {
    vi.useFakeTimers();
    const targetElement: HTMLElement = document.createElement("div");
    addElementIntoBody(targetElement);
    const model: PopupModel = new PopupModel("sv-list", {}, { isFocusedContent: true });
    const viewModel: PopupDropdownViewModel = createPopupViewModelTest(model, targetElement) as PopupDropdownViewModel;
    try {
      viewModel.initializePopupContainer();
      viewModel.container.innerHTML = "<div class=\"sv-popup\"><div class=\"sv-popup__container\"><div class=\"sv-popup__body-content\">" +
        "<div class=\"sv-popup__scrolling-content\"><div class=\"sv-popup__content\"><input id=\"popupInput\" /></div></div></div></div></div>";
      const input = viewModel.container.querySelector("#popupInput");
      model.isVisible = true;
      expect(viewModel.isVisible, "#1").toBe(true);
      viewModel.updateOnShowing();
      expect(viewModel.isPositionSet, "#2").toBe(true);
      expect(document.activeElement === input, "#3: not focused yet").toBe(false);
      vi.advanceTimersByTime(100);
      expect(document.activeElement === input, "#4: the input is focused").toBe(true);
    } finally {
      viewModel.dispose();
      targetElement.remove();
      vi.useRealTimers();
    }
  });
  function setupFocusedPopup(isModal: boolean = false) {
    const targetElement: HTMLElement = document.createElement("div");
    addElementIntoBody(targetElement);
    const model: PopupModel = new PopupModel("sv-list", {}, { isFocusedContent: true, isModal });
    const viewModel: PopupBaseViewModel = createPopupViewModelTest(model, targetElement);
    viewModel.initializePopupContainer();
    viewModel.container.innerHTML = "<div class=\"sv-popup\"><div class=\"sv-popup__container\"><div class=\"sv-popup__body-content\">" +
      "<div class=\"sv-popup__scrolling-content\"><div class=\"sv-popup__content\"><input id=\"popupInput1\" /><input id=\"popupInput2\" />" +
      "</div></div></div></div></div>";
    const input1 = viewModel.container.querySelector("#popupInput1") as HTMLElement;
    const input2 = viewModel.container.querySelector("#popupInput2") as HTMLElement;
    return { targetElement, model, viewModel, input1, input2 };
  }
  test("A popup shown twice in a row focuses its first input once, 100 ms after the last show, and keeps a later focus", () => {
    vi.useFakeTimers();
    const { targetElement, model, viewModel, input1, input2 } = setupFocusedPopup();
    try {
      model.isVisible = true;
      viewModel.updateOnShowing();
      vi.advanceTimersByTime(50);
      viewModel.updateOnShowing();
      vi.advanceTimersByTime(50);
      expect(document.activeElement === input1, "#1: not focused 100 ms after the first show").toBe(false);
      vi.advanceTimersByTime(50);
      expect(document.activeElement === input1, "#2: focused 100 ms after the second show").toBe(true);
      input2.focus();
      vi.advanceTimersByTime(200);
      expect(document.activeElement === input2, "#3: the second input keeps the focus").toBe(true);
    } finally {
      viewModel.dispose();
      targetElement.remove();
      vi.useRealTimers();
    }
  });
  test("A popup hidden before its first input is focused does not take the focus afterwards", () => {
    vi.useFakeTimers();
    const { targetElement, model, viewModel } = setupFocusedPopup();
    try {
      model.isVisible = true;
      viewModel.updateOnShowing();
      vi.advanceTimersByTime(50);
      model.isVisible = false;
      expect(viewModel.isVisible, "#1: hidden").toBe(false);
      vi.advanceTimersByTime(200);
      expect(viewModel.container.contains(document.activeElement), "#2: the focus is not inside the popup").toBe(false);
    } finally {
      viewModel.dispose();
      targetElement.remove();
      vi.useRealTimers();
    }
  });
  test("Disposing a popup before its first input is focused cancels the pending focus", () => {
    vi.useFakeTimers();
    try {
      [false, true].forEach((isModal) => {
        const { targetElement, model, viewModel } = setupFocusedPopup(isModal);
        const caption = isModal ? "modal" : "dropdown";
        try {
          model.isVisible = true;
          viewModel.updateOnShowing();
          vi.advanceTimersByTime(50);
          const activeElement = document.activeElement;
          expect(vi.getTimerCount(), `#1 ${caption}: the focus is pending`).toBe(1);
          viewModel.dispose();
          expect(vi.getTimerCount(), `#2 ${caption}: the pending focus is cancelled`).toBe(0);
          expect(() => vi.advanceTimersByTime(200), `#3 ${caption}`).not.toThrow();
          expect(document.activeElement === activeElement, `#4 ${caption}: the focus did not move`).toBe(true);
        } finally {
          targetElement.remove();
        }
      });
    } finally {
      vi.useRealTimers();
    }
  });
  describe("hideOnFocusOut", () => {
    function setup(hideOnFocusOut: boolean) {
      const res = setupFocusedPopup();
      res.model.hideOnFocusOut = hideOnFocusOut;
      const outside = document.createElement("button");
      addElementIntoBody(outside);
      res.model.isVisible = true;
      return Object.assign(res, { outside, cleanUp: () => { res.viewModel.dispose(); res.targetElement.remove(); outside.remove(); } });
    }
    const focusOut = (target: HTMLElement, relatedTarget: HTMLElement | null): FocusEvent => {
      const event = new FocusEvent("focusout", { relatedTarget: relatedTarget, bubbles: true });
      Object.defineProperty(event, "target", { value: target });
      return event;
    };
    test("off by default: the focus leaving the popup does not hide it", () => {
      const { model, viewModel, input1, outside, cleanUp } = setup(false);
      try {
        expect(new PopupModel("sv-list", {}).hideOnFocusOut, "#1").toBe(false);
        viewModel.blur(focusOut(input1, outside));
        expect(model.isVisible, "#2").toBe(true);
      } finally {
        cleanUp();
      }
    });
    test("the focus gone to an element outside hides the popup and stays there", () => {
      vi.useFakeTimers();
      const { targetElement, model, viewModel, input1, outside, cleanUp } = setup(true);
      try {
        targetElement.tabIndex = 0;
        targetElement.focus();
        viewModel.updateOnShowing();
        vi.advanceTimersByTime(100);
        expect(document.activeElement === input1, "#1: the focus is inside").toBe(true);
        outside.focus();
        viewModel.blur(focusOut(input1, outside));
        expect(model.isVisible, "#2: hidden").toBe(false);
        expect(document.activeElement === outside, "#3: the focus is not taken back").toBe(true);
      } finally {
        cleanUp();
        vi.useRealTimers();
      }
    });
    test("the focus gone nowhere - a click on the page, another window - hides the popup", () => {
      const { model, viewModel, input1, cleanUp } = setup(true);
      try {
        viewModel.blur(focusOut(input1, null));
        expect(model.isVisible).toBe(false);
      } finally {
        cleanUp();
      }
    });
    // A popup opened from this one is drawn inside it: only a modal one is mounted elsewhere.
    test("the focus within the popup or an element removed from the page does not hide it", () => {
      const { model, viewModel, input1, input2, cleanUp } = setup(true);
      const nested = document.createElement("div");
      nested.innerHTML = "<div class=\"sv-popup\"><div class=\"sv-popup__container\"><input /></div></div>";
      viewModel.container.querySelector(".sv-popup__content")?.appendChild(nested);
      try {
        viewModel.blur(focusOut(input1, input2));
        expect(model.isVisible, "#1: another input of the popup").toBe(true);
        viewModel.blur(focusOut(input1, viewModel.container.querySelector(".sv-popup") as HTMLElement));
        expect(model.isVisible, "#2: the popup's own layer").toBe(true);
        viewModel.blur(focusOut(input1, nested.querySelector("input") as HTMLElement));
        expect(model.isVisible, "#3: a popup opened from this one").toBe(true);
        const removed = document.createElement("input");
        viewModel.blur(focusOut(removed, null));
        expect(model.isVisible, "#4: drawn anew, not left").toBe(true);
      } finally {
        cleanUp();
      }
    });
    test("the focus gone into another popup - another chip's menu - hides it", () => {
      const { model, viewModel, input1, cleanUp } = setup(true);
      const other = document.createElement("div");
      other.innerHTML = "<div class=\"sv-popup\"><div class=\"sv-popup__container\"><input /></div></div>";
      addElementIntoBody(other);
      try {
        viewModel.blur(focusOut(input1, other.querySelector("input") as HTMLElement));
        expect(model.isVisible).toBe(false);
      } finally {
        other.remove();
        cleanUp();
      }
    });
    // A dropdown in the popup - the operator of a filter chip's menu - lets its blur go on to the popup.
    // survey-js-ui binds both natively (preact/compat makes onBlur a focusout); React's onBlur is a focusout too.
    test("the focus leaving a dropdown inside the popup hides it", () => {
      const { model, viewModel, input1, outside, cleanUp } = setup(true);
      const survey = new SurveyModel({ elements: [{ type: "dropdown", name: "q1", choices: ["a", "b"] }] });
      const question = <QuestionDropdownModel>survey.getQuestionByName("q1");
      try {
        expect(question.dropdownListModel, "#1: made as the dropdown takes the focus").toBeTruthy();
        input1.addEventListener("focusout", (e: FocusEvent) => { question.onBlur(e); });
        (viewModel.container.querySelector(".sv-popup") as HTMLElement).addEventListener("focusout", (e: Event) => { viewModel.blur(e); });
        input1.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: outside }));
        expect(model.isVisible, "#2: hidden").toBe(false);
      } finally {
        survey.dispose();
        cleanUp();
      }
    });
    test("the focus moved before the popup took it - a quick click elsewhere - hides it instead, and stays there", () => {
      vi.useFakeTimers();
      const { targetElement, model, viewModel, input1, outside, cleanUp } = setup(true);
      try {
        targetElement.tabIndex = 0;
        targetElement.focus();
        viewModel.updateOnShowing();
        vi.advanceTimersByTime(50);
        outside.focus();
        vi.advanceTimersByTime(50);
        expect(model.isVisible, "#1: hidden").toBe(false);
        expect(document.activeElement === outside, "#2: the focus stays").toBe(true);
        expect(document.activeElement === input1, "#3").toBe(false);
      } finally {
        cleanUp();
        vi.useRealTimers();
      }
    });
  });
  test("hasBeenShown: turns true on the first show and stays true after hiding", () => {
    const model: PopupModel = new PopupModel("sv-list", {});
    const viewModel = createPopupViewModel(model);
    let log = "";
    viewModel.registerFunctionOnPropertyValueChanged("hasBeenShown", () => { log += "->" + viewModel.hasBeenShown; });
    model.isVisible = true;
    expect(viewModel.hasBeenShown, "#1: shown").toBe(true);
    model.isVisible = false;
    expect(viewModel.isVisible, "#2: hidden").toBe(false);
    expect(viewModel.hasBeenShown, "#2: hidden").toBe(true);
    model.isVisible = true;
    expect(viewModel.hasBeenShown, "#3: shown again").toBe(true);
    model.isVisible = false;
    expect(viewModel.hasBeenShown, "#4: hidden again").toBe(true);
    expect(log, "#5: changed once").toBe("->true");
    viewModel.dispose();
  });
  test("hasBeenShown: a never-shown popup is not marked shown", () => {
    const model: PopupModel = new PopupModel("sv-list", {});
    const viewModel = createPopupViewModel(model);
    expect(viewModel.hasBeenShown, "#1: created").toBe(false);
    model.hide();
    model.title = "Title";
    model.isVisible = false;
    expect(viewModel.hasBeenShown, "#2: hidden, changed").toBe(false);
    viewModel.model = new PopupModel("sv-list", {});
    expect(viewModel.hasBeenShown, "#3: another hidden model").toBe(false);
    viewModel.dispose();

    const shownModel: PopupModel = new PopupModel("sv-list", {});
    shownModel.isVisible = true;
    const shownViewModel = createPopupViewModel(shownModel);
    expect(shownViewModel.hasBeenShown, "#4: created for a shown model").toBe(true);
    shownViewModel.dispose();
  });
});
