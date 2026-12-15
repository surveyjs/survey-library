import { settings } from "../settings";
import { DomDocumentHelper } from "../global_variables_utils";
import { getClosestSurveyScroller, revealElementHorizontally, scrollElementIntoScroller } from "./scroll-utils";

export type FocusElementTarget = string | (() => HTMLElement);

export interface IFocusElementOptions {
  containerEl?: HTMLElement;
  // The survey positions the focused question itself (autoCenterFocusedQuestion),
  // so native focus scrolling is suppressed.
  scrollIntoScroller?: boolean;
  // Brings the element into the window when scrollIntoScroller is off. SurveyElement passes
  // its public static ScrollElementToViewCore here so overrides of that entry point still apply.
  scrollIntoView?: (el: HTMLElement) => void;
}

export function findFocusElement(target: FocusElementTarget, containerEl?: HTMLElement): HTMLElement {
  const { root } = settings.environment;
  if (!root && !containerEl) return null;
  if (typeof target == "string") {
    return containerEl ? containerEl.querySelector(`#${CSS.escape(target)}`) : root.getElementById(target);
  }
  return target();
}

/* The element that has the keyboard focus. A shadow root keeps its own activeElement, and its host is the
   document's: the open shadow roots are followed down, so a survey rendered into one without
   settings.environment is found too. */
export function getActiveElement(): Element {
  const doc = DomDocumentHelper.getDocument();
  if (!doc) return null;
  const root: any = settings.environment.root || doc;
  let active: Element = (!!root && root.activeElement) || doc.activeElement;
  while(!!active && !!active.shadowRoot && !!active.shadowRoot.activeElement) {
    active = active.shadowRoot.activeElement;
  }
  return active;
}
// The keyboard focus is on nothing (<body>).
export function isFocusIdle(): boolean {
  const doc = DomDocumentHelper.getDocument();
  if (!doc) return false;
  const active = getActiveElement();
  return !active || active === doc.body;
}
// The element a renderer handed over, or the one with the given id when it has not.
function getRenderedElement(elementId: string, element?: HTMLElement): HTMLElement {
  if (!!element) return element;
  const doc = DomDocumentHelper.getDocument();
  const root: any = settings.environment.root || doc;
  return !!root && typeof root.getElementById === "function" ? root.getElementById(elementId) : null;
}
// The focused element, when it is inside the given element (looked up by id when it is not given).
export function getFocusedElementInside(elementId: string, element?: HTMLElement): HTMLElement {
  if (isFocusIdle()) return null;
  const active = getActiveElement();
  const el = getRenderedElement(elementId, element);
  return !!active && !!el && el.contains(active) ? <HTMLElement>active : null;
}
// The given element (looked up by id when it is not given) contains the target.
export function isInsideRenderedElement(target: Element, elementId: string, element?: HTMLElement): boolean {
  const el = getRenderedElement(elementId, element);
  return !!target && !!el && el.contains(target);
}
// The first element that matches the selector inside the given element (looked up by id when it is not given).
export function findInsideRenderedElement(selector: string, elementId: string, element?: HTMLElement): HTMLElement {
  const el = getRenderedElement(elementId, element);
  return !!el ? el.querySelector(selector) : null;
}
/* Is the keyboard focus where a late answer may still move it from: on nothing (<body>) or inside
   the given element (looked up by id when the renderer has not handed it over)? Anywhere else the
   respondent has gone on, and pulling the focus back would be wrong. */
export function isFocusInsideOrIdle(elementId: string, element?: HTMLElement): boolean {
  if (!DomDocumentHelper.getDocument()) return false;
  return isFocusIdle() || !!getFocusedElementInside(elementId, element);
}

// https://stackoverflow.com/questions/19669786/check-if-element-is-visible-in-dom
export function canFocusElement(el: HTMLElement): boolean {
  return !!el && !(<any>el)["disabled"] && el.style.display !== "none" && el.offsetParent !== null;
}

export function getFocusOptions(preventScroll: boolean): FocusOptions {
  // Keep the keyboard focus ring so :focus-visible styles apply (radio, checkbox, boolean, image picker).
  const res: any = { focusVisible: true };
  if (preventScroll) {
    res.preventScroll = true;
  }
  return res;
}

export function focusElementCore(target: FocusElementTarget, options: IFocusElementOptions = {}): boolean {
  const el = findFocusElement(target, options.containerEl);
  if (!canFocusElement(el)) return false;
  if (options.scrollIntoScroller) {
    // Native focus scrolling fights the centering animation; preventScroll lets the
    // survey move the focused question itself.
    const scroller = getClosestSurveyScroller(el);
    if (scroller) {
      scrollElementIntoScroller(el, scroller);
    }
    // preventScroll also switches off the native horizontal reveal, e.g. of a matrix cell
    // outside the visible part of its horizontally scrolling table.
    revealElementHorizontally(el);
    el.focus(getFocusOptions(true));
  } else {
    options.scrollIntoView && options.scrollIntoView(el);
    el.focus(getFocusOptions(false));
  }
  return true;
}

// Returns whether the element was focused immediately. On failure (or when isTimeOut is set)
// one more attempt runs after a delay, for elements that are not rendered yet.
export function focusElement(target: FocusElementTarget, isTimeOut: boolean, options: IFocusElementOptions = {}): boolean {
  if (!target || !DomDocumentHelper.isAvailable()) return false;
  const res: boolean = !isTimeOut ? focusElementCore(target, options) : false;
  if (!res) {
    setTimeout(() => {
      focusElementCore(target, options);
    }, isTimeOut ? 100 : 10);
  }
  return res;
}
