// Setup file for Vitest. Mirrors the side-effect imports and global settings
// from the Karma+QUnit entry barrel at tests/entries/test.ts.
import { afterAll, afterEach, beforeAll, chai, expect, vi } from "vitest";
import "../src/localization/russian";
import "../src/localization/french";
import "../src/localization/finnish";
import "../src/localization/german";
import { settings } from "../src/settings";
import { Base } from "../src/base";
import { QuestionRecordItem } from "../src/question_records";
import { ComponentCollection } from "../src/question_custom";
import { surveyLocalization } from "../src/surveyStrings";
import { FunctionFactory } from "../src/functionsfactory";
import { ElementFactory } from "../src/questionfactory";
import { RendererFactory } from "../src/rendererFactory";
import { CustomWidgetCollection } from "../src/questionCustomWidgets";
import { _setIsTouch } from "../src/utils/devices";
import { reducedMotionMediaQuery } from "../src/utils/reduced-motion";
import { mediaQueries, restoreSettings, windowSize } from "./test-baseline";

// jsdom has no constructable stylesheets, so each afterRenderSurvey falls to
// applyBaseThemeVariablesInline in src/utils/base-theme-init.ts and writes 1,751
// variables. cssstyle re-serializes the whole cssText on each setProperty, so one
// render costs about 850 ms. Browsers do not take this path, so the stub lives here
// and not in src. tests/csp_tests.ts removes it to test that fallback.
// Files under `@vitest-environment node` (tests/interview) have no DOM to stub.
if (typeof CSSStyleSheet !== "undefined") {
  (CSSStyleSheet.prototype as any).replaceSync = function () { /* no-op */ };
  // The array is kept from the first read on, so a push() is not lost the way a fresh [] would lose it.
  const adopted = { configurable: true, get(this: any) { return this.__adopted || (this.__adopted = []); }, set(this: any, v: any) { this.__adopted = v; } };
  Object.defineProperty(Document.prototype, "adoptedStyleSheets", adopted);
  Object.defineProperty(ShadowRoot.prototype, "adoptedStyleSheets", adopted);
}

settings.animationEnabled = false;
settings.dropdownSearchDelay = 0;

// jsdom exposes `ontouchstart` on window, which makes the device-detection
// heuristic in src/utils/devices.ts treat the test environment as a touch
// device by default. The legacy Karma/QUnit environment ran in a real desktop
// browser where `IsTouch` was false; mirror that here so behavior gated on
// `IsTouch` (e.g. `ListModel.focusFirstVisibleItem`) matches Karma. Tests
// that need touch behavior call `_setIsTouch(true)` explicitly and reset it
// in their own teardown.
_setIsTouch(false);

// jsdom does not implement matchMedia. SurveyJS responsive logic and popup
// displayMode use it. Provide a controllable registry.
if (typeof (globalThis as any).matchMedia === "undefined") {
  (globalThis as any).matchMedia = function (query: string) {
    let entry = mediaQueries.get(query);
    if (!entry) {
      entry = { matches: false, listeners: new Set() };
      mediaQueries.set(query, entry);
    }
    const captured = entry;
    return {
      get matches() { return captured.matches; },
      media: query,
      onchange: null,
      addListener(cb: (e: any) => void) { captured.listeners.add(cb); },
      removeListener(cb: (e: any) => void) { captured.listeners.delete(cb); },
      addEventListener(_t: string, cb: (e: any) => void) { captured.listeners.add(cb); },
      removeEventListener(_t: string, cb: (e: any) => void) { captured.listeners.delete(cb); },
      dispatchEvent() { return false; },
    };
  };
  (globalThis as any).__setMatchMedia = function (query: string, matches: boolean) {
    let entry = mediaQueries.get(query);
    if (!entry) {
      entry = { matches, listeners: new Set() };
      mediaQueries.set(query, entry);
      return;
    }
    if (entry.matches === matches) return;
    entry.matches = matches;
    entry.listeners.forEach((cb) => cb({ matches, media: query }));
  };
  if (typeof (globalThis as any).window !== "undefined") {
    (globalThis as any).window.matchMedia = (globalThis as any).matchMedia;
  }
}

// jsdom has no CSS.escape. The polyfill follows the CSSOM algorithm for the cases ids hit: a leading
// digit (or "-" + digit) becomes a code point escape, so an id like "1-sq_0" gives a valid "#\31 -sq_0".
const cssEscapePolyfill = (s: string): string => {
  const str = String(s);
  let res = "";
  for (let i = 0; i < str.length; i++) {
    const c = str.charAt(i);
    const isDigit = c >= "0" && c <= "9";
    if (isDigit && (i === 0 || (i === 1 && str.charAt(0) === "-"))) {
      res += "\\" + str.charCodeAt(i).toString(16) + " ";
    } else if (i === 0 && c === "-" && str.length === 1) {
      res += "\\-";
    } else {
      res += /[\w-]/.test(c) || str.charCodeAt(i) >= 0x80 ? c : "\\" + c;
    }
  }
  return res;
};
if (typeof (globalThis as any).CSS === "undefined") {
  (globalThis as any).CSS = { escape: cssEscapePolyfill };
} else if (typeof (globalThis as any).CSS.escape !== "function") {
  (globalThis as any).CSS.escape = cssEscapePolyfill;
}

// jsdom's `Selection` does not implement the non-standard `modify()` method.
// `sanitizeEditableContent()` calls `selection.modify("extend", "forward",
// "character")` to walk a contenteditable cursor. Provide a minimal polyfill
// that supports just the (alter, direction, granularity) combinations we use:
// extend|move x left|right|forward|backward x character. Also patch
// `Selection.toString()` so cross-node ranges concatenate <br> as "\n",
// matching browser behavior the sanitizer relies on. Idempotent.
if (typeof (globalThis as any).window !== "undefined" &&
    typeof (globalThis as any).window.getSelection === "function") {
  const __sampleSel = (globalThis as any).window.getSelection();
  const __selProto = __sampleSel && Object.getPrototypeOf(__sampleSel);
  // Helper: serialize a node tree as innerText (text + br -> "\n").
  const __renderText = (node: Node): string => {
    let out = "";
    const kids = (node as any).childNodes;
    if (!kids) return out;
    for (let i = 0; i < kids.length; i++) {
      const c: any = kids[i];
      if (c.nodeType === 3 /* TEXT_NODE */) out += c.data;
      else if (c.nodeName === "BR") out += "\n";
      else if (c.nodeType === 1 /* ELEMENT_NODE */) out += __renderText(c);
    }
    return out;
  };
  // Flatten a subtree into per-character entries: 1 entry per text-node
  // char, 1 entry "\n" per <br>. Used to compute selection.toString() in a
  // way that matches real-browser behavior across mixed text/<br> ranges.
  const __flattenChars = (root: Node): string[] => {
    const out: string[] = [];
    const walk = (n: Node) => {
      if (n.nodeType === 3) {
        const d = (n as Text).data;
        for (let i = 0; i < d.length; i++) out.push(d[i]);
        return;
      }
      if (n.nodeName === "BR") { out.push("\n"); return; }
      const kids = (n as any).childNodes;
      if (!kids) return;
      for (let i = 0; i < kids.length; i++) walk(kids[i]);
    };
    walk(root);
    return out;
  };
  // Visible-text offset of (target, targetOffset) within `ancestor`. Each
  // text char and each <br> count as 1. A boundary positioned INSIDE an
  // empty <br> at offset 0 is treated as PAST the br (real-browser semantic).
  const __visibleOffset = (ancestor: Node, target: Node, targetOffset: number): number => {
    let count = 0;
    let found = false;
    const walk = (node: Node) => {
      if (found) return;
      if (node === target) {
        if (node.nodeType === 3) {
          const data = (node as Text).data;
          count += Math.min(targetOffset, data.length);
        } else if (node.nodeName === "BR") {
          count += 1;
        } else {
          const kids = (node as any).childNodes;
          for (let i = 0; i < targetOffset && i < kids.length; i++) {
            walk(kids[i]);
            if (found) return;
          }
        }
        found = true;
        return;
      }
      if (node.nodeType === 3) {
        count += (node as Text).data.length;
        return;
      }
      if (node.nodeName === "BR") {
        count += 1;
        return;
      }
      const kids = (node as any).childNodes;
      if (!kids) return;
      for (let i = 0; i < kids.length; i++) {
        walk(kids[i]);
        if (found) return;
      }
    };
    walk(ancestor);
    return count;
  };
  if (__selProto && !__selProto.__sv_polyfilled) {
    // Override toString to mirror what sanitizeEditableContent expects from
    // a real browser selection across mixed text/<br> nodes. Each char and
    // each <br>="\n" contribute one position.
    __selProto.toString = function () {
      if (this.rangeCount === 0) return "";
      const range = this.getRangeAt(0);
      const ancestor = range.commonAncestorContainer;
      const startN = __visibleOffset(ancestor, range.startContainer, range.startOffset);
      const endN = __visibleOffset(ancestor, range.endContainer, range.endOffset);
      if (endN <= startN) return "";
      const chars = __flattenChars(ancestor);
      return chars.slice(startN, endN).join("");
    };
    __selProto.modify = function (alter: string, direction: string, granularity: string) {
      if (this.rangeCount === 0) return;
      const range = this.getRangeAt(0);
      const forward = direction === "right" || direction === "forward";
      let node: Node | null = forward ? range.endContainer : range.startContainer;
      let offset = forward ? range.endOffset : range.startOffset;
      const stepForward = (): boolean => {
        while(node) {
          if (node.nodeType === Node.TEXT_NODE) {
            const len = (node as Text).data.length;
            if (offset < len) { offset += 1; return true; }
            const parent = node.parentNode;
            if (!parent) return false;
            offset = Array.prototype.indexOf.call(parent.childNodes, node) + 1;
            node = parent;
            continue;
          }
          const elem = node as Element;
          if (offset < elem.childNodes.length) {
            const child = elem.childNodes[offset];
            if (child.nodeType === Node.TEXT_NODE) {
              if ((child as Text).data.length > 0) { node = child; offset = 1; return true; }
              offset += 1; continue;
            }
            const childEl = child as Element;
            const noChildren = !childEl.childNodes || childEl.childNodes.length === 0;
            if (noChildren) { offset += 1; return true; }
            node = childEl; offset = 0; continue;
          }
          const parent = node.parentNode;
          if (!parent) return false;
          offset = Array.prototype.indexOf.call(parent.childNodes, node) + 1;
          node = parent;
        }
        return false;
      };
      const stepBackward = (): boolean => {
        while(node) {
          if (node.nodeType === Node.TEXT_NODE) {
            if (offset > 0) { offset -= 1; return true; }
            const parent = node.parentNode;
            if (!parent) return false;
            offset = Array.prototype.indexOf.call(parent.childNodes, node);
            node = parent;
            continue;
          }
          const elem = node as Element;
          if (offset > 0) {
            const child = elem.childNodes[offset - 1];
            if (child.nodeType === Node.TEXT_NODE) {
              const len = (child as Text).data.length;
              if (len > 0) { node = child; offset = len - 1; return true; }
              offset -= 1; continue;
            }
            const childEl = child as Element;
            const noChildren = !childEl.childNodes || childEl.childNodes.length === 0;
            if (noChildren) { offset -= 1; return true; }
            node = childEl; offset = childEl.childNodes.length; continue;
          }
          const parent = node.parentNode;
          if (!parent) return false;
          offset = Array.prototype.indexOf.call(parent.childNodes, node);
          node = parent;
        }
        return false;
      };
      if (granularity === "character") {
        if (forward) stepForward(); else stepBackward();
      } else if (granularity === "word") {
        if (node && node.nodeType === Node.TEXT_NODE) {
          const text = (node as Text).data;
          if (forward) {
            const re = /\S+/g;
            re.lastIndex = offset;
            const m = re.exec(text);
            offset = m ? m.index + m[0].length : text.length;
          } else {
            const before = text.slice(0, offset);
            const m = /\S+\s*$/.exec(before);
            offset = m ? m.index : 0;
          }
        }
      }
      if (!node) return;
      const isExtend = alter === "extend";
      if (isExtend) {
        if (forward) range.setEnd(node, offset);
        else range.setStart(node, offset);
      } else {
        range.setStart(node, offset);
        range.setEnd(node, offset);
      }
    };
    __selProto.__sv_polyfilled = true;
  }
}

// jsdom does not implement HTMLElement.innerText. sanitizeEditableContent
// reads and writes it. Provide a minimal polyfill: getter renders text with
// <br> as "\n"; setter splits on "\n" and creates text/<br> children.
if (typeof (globalThis as any).window !== "undefined" &&
    typeof (globalThis as any).window.HTMLElement !== "undefined") {
  const __HEProto: any = (globalThis as any).window.HTMLElement.prototype;
  const __probe = (globalThis as any).document?.createElement?.("span");
  if (__probe && typeof (__probe as any).innerText === "undefined" && !__HEProto.__sv_innerTextPolyfilled) {
    const __renderTextEl = (node: Node): string => {
      let out = "";
      const kids = (node as any).childNodes;
      if (!kids) return out;
      for (let i = 0; i < kids.length; i++) {
        const c: any = kids[i];
        if (c.nodeType === 3) out += c.data;
        else if (c.nodeName === "BR") out += "\n";
        else if (c.nodeType === 1) out += __renderTextEl(c);
      }
      return out;
    };
    Object.defineProperty(__HEProto, "innerText", {
      configurable: true,
      get(this: HTMLElement) { return __renderTextEl(this); },
      set(this: HTMLElement, value: any) {
        while(this.firstChild)this.removeChild(this.firstChild);
        const doc = this.ownerDocument || (globalThis as any).document;
        const parts = String(value == null ? "" : value).split("\n");
        for (let i = 0; i < parts.length; i++) {
          if (i > 0)this.appendChild(doc.createElement("br"));
          if (parts[i].length > 0)this.appendChild(doc.createTextNode(parts[i]));
        }
      },
    });
    __HEProto.__sv_innerTextPolyfilled = true;
  }
}

// jsdom does not parse comma-separated CSS shorthand values like
// `animationDuration: "5s, 3ms"` through `getComputedStyle`, and returns the
// empty string for unset animation-* properties (real browsers default to
// "0s"/"none"). The `AnimationUtils.getAnimationDuration` helper relies on
// the round-trip and on the "0s" defaults. Wrap `window.getComputedStyle`
// with a Proxy that falls back to inline style and finally to a sane
// browser-style default for the animation-* shorthand props.
//
// Re-applied in `afterEach` (see end of file) so tests that override
// `window.getComputedStyle` and forget to restore it cannot poison downstream
// tests.
function __sv_installGetComputedStylePolyfills() {
  if (typeof (globalThis as any).window === "undefined" ||
      typeof (globalThis as any).window.getComputedStyle !== "function") {
    return;
  }
  const __win: any = (globalThis as any).window;
  // If a previous install is still the active reference, nothing to do.
  if (__win.getComputedStyle === __win.__sv_getComputedStylePatched) return;
  // Capture the current (possibly test-overridden) `getComputedStyle` as the
  // inner implementation. If the override returned a plain object (no
  // `getPropertyValue`), our proxy still works for the animation-* and
  // custom-property cases we care about.
  const __innerGCSRaw = __win.getComputedStyle.bind(__win);
  const __animDefaults: Record<string, string> = {
    animationDuration: "0s",
    animationDelay: "0s",
    animationName: "none",
  };
  // Real browsers normalize CSS time values to seconds for computed style
  // (e.g. `"3ms"` -> `"0.003s"`). jsdom returns the raw string. The
  // production `getMsFromRule` helper assumes the trailing unit is exactly
  // one character (an "s"), so an unnormalized `"3ms"` becomes `NaN`.
  // Normalize each comma-separated entry the same way real browsers do.
  const __normalizeAnimTime = (value: string): string => {
    if (!value) return value;
    return value.split(",").map((part) => {
      const t = part.trim();
      const m = /^(-?\d*\.?\d+)ms$/i.exec(t);
      if (m) return (parseFloat(m[1]) / 1000) + "s";
      return t;
    }).join(", ");
  };
  // Custom-property inheritance fallback (replaces the second
  // `getPropertyValue` patch that used to live below).
  const __lookupCustomProp = (el: Element | null, name: string): string => {
    let cur: Element | null = el;
    while(cur) {
      const inline = (cur as HTMLElement).style;
      if (inline) {
        const v = inline.getPropertyValue(name);
        if (v) return v;
      }
      cur = cur.parentElement;
    }
    return "";
  };
  const patched = function (el: Element, pseudo?: string | null) {
    const cs = __innerGCSRaw(el, pseudo as any);
    // Custom-property inheritance: patch getPropertyValue on the underlying
    // CSSStyleDeclaration when present.
    if (cs && typeof (cs as any).getPropertyValue === "function" && !(cs as any).__sv_customPropPatched) {
      const origGet = (cs as any).getPropertyValue.bind(cs);
      (cs as any).getPropertyValue = function (name: string) {
        const v = origGet(name);
        if (v) return v;
        if (typeof name === "string" && name.startsWith("--")) {
          return __lookupCustomProp(el, name);
        }
        return v;
      };
      (cs as any).__sv_customPropPatched = true;
    }
    return new Proxy(cs, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && prop in __animDefaults) {
          let v = (target as any)[prop];
          if (!v) {
            const inline = (el as HTMLElement).style ? (el as HTMLElement).style[prop as any] : "";
            v = inline || __animDefaults[prop];
          }
          if (prop === "animationDuration" || prop === "animationDelay") {
            v = __normalizeAnimTime(v);
          }
          return v;
        }
        return Reflect.get(target, prop, receiver);
      },
    });
  };
  __win.getComputedStyle = patched;
  __win.__sv_getComputedStylePatched = patched;
  if (typeof (globalThis as any).getComputedStyle === "function") {
    (globalThis as any).getComputedStyle = patched;
  }
}
__sv_installGetComputedStylePolyfills();

// jsdom's requestAnimationFrame uses setTimeout(cb, 16). Some SurveyJS code
// schedules rAF chains during synchronous test flow; Vitest tests that don't
// await time will miss the callback. Replace with a microtask-fast variant
// that still defers (so re-entrancy works) but resolves on next macrotask.
if (typeof (globalThis as any).requestAnimationFrame === "function") {
  const __origRAF = (globalThis as any).requestAnimationFrame;
  const __origCAF = (globalThis as any).cancelAnimationFrame;
  (globalThis as any).requestAnimationFrame = (cb: (t: number) => void) => {
    return setTimeout(() => cb(performance.now()), 0) as any;
  };
  (globalThis as any).cancelAnimationFrame = (id: any) => clearTimeout(id);
  (globalThis as any).__restoreRAF = () => {
    (globalThis as any).requestAnimationFrame = __origRAF;
    (globalThis as any).cancelAnimationFrame = __origCAF;
  };
}

// jsdom does not implement ResizeObserver, but survey-library's responsive
// logic constructs `new ResizeObserver(...)` during `afterRender`. Provide a
// no-op stub so tests that don't care about responsive behavior don't crash.
// Tests that DO care can still override `window.ResizeObserver` per-test.
if (typeof (globalThis as any).ResizeObserver === "undefined") {
  (globalThis as any).ResizeObserver = class {
    observe() { /* no-op */ }
    unobserve() { /* no-op */ }
    disconnect() { /* no-op */ }
  };
}

// jsdom does not implement AnimationEvent. Tests that dispatch
// `new AnimationEvent("animationend")` need a constructible event class.
// Map it to the standard Event so handlers can still receive a plain Event.
if (typeof (globalThis as any).AnimationEvent === "undefined") {
  (globalThis as any).AnimationEvent = class extends Event {
    constructor(type: string, init?: EventInit) { super(type, init); }
  };
}

// (Custom-property inheritance for `getComputedStyle().getPropertyValue("--*")`
// is folded into `__sv_installGetComputedStylePolyfills` above.)

// jsdom does not implement HTMLCanvasElement.getContext (without the optional
// `canvas` npm package). signature_pad and rating-color logic both require a
// 2D context. Provide a minimal stub that returns no-op methods plus a
// settable `fillStyle` (rating-color logic reads back the normalized color).
// Tests that need real canvas rendering must run under Karma + real browser.
//
// `fillStyle`/`strokeStyle` mimic the real-browser color-normalization
// behavior: assigning a parseable CSS color stores the normalized form
// (`#rrggbb` for opaque, `rgba(r, g, b, a)` otherwise); assigning an
// unparseable value is silently ignored, leaving the previous value intact.
// This is what `src/question_rating.ts#getRGBColor` relies on to translate
// CSS variables (hex, named, `rgb(...)`, `rgba(...)`) into the canonical
// `[r, g, b, a]` array used to build `--sd-rating-item-color` styles.
if (typeof (globalThis as any).HTMLCanvasElement !== "undefined") {
  const proto: any = (globalThis as any).HTMLCanvasElement.prototype;
  if (!proto.__sv_getContext_stubbed) {
    // Minimal CSS named-color table covering values used by the rating-color
    // tests. Extend if other tests start exercising additional names.
    const NAMED_COLORS: Record<string, [number, number, number]> = {
      black: [0, 0, 0],
      white: [255, 255, 255],
      red: [255, 0, 0],
      green: [0, 128, 0],
      blue: [0, 0, 255],
      gold: [255, 215, 0],
      silver: [192, 192, 192],
      gray: [128, 128, 128],
      grey: [128, 128, 128],
      yellow: [255, 255, 0],
      orange: [255, 165, 0],
      transparent: [0, 0, 0],
    };
    const parseCssColor = (value: unknown): [number, number, number, number] | null => {
      if (typeof value !== "string") return null;
      const s = value.trim().toLowerCase();
      if (!s) return null;
      let m = /^#([0-9a-f]{3})$/.exec(s);
      if (m) {
        const r = parseInt(m[1][0] + m[1][0], 16);
        const g = parseInt(m[1][1] + m[1][1], 16);
        const b = parseInt(m[1][2] + m[1][2], 16);
        return [r, g, b, 1];
      }
      m = /^#([0-9a-f]{6})$/.exec(s);
      if (m) {
        return [
          parseInt(m[1].slice(0, 2), 16),
          parseInt(m[1].slice(2, 4), 16),
          parseInt(m[1].slice(4, 6), 16),
          1,
        ];
      }
      m = /^#([0-9a-f]{8})$/.exec(s);
      if (m) {
        return [
          parseInt(m[1].slice(0, 2), 16),
          parseInt(m[1].slice(2, 4), 16),
          parseInt(m[1].slice(4, 6), 16),
          parseInt(m[1].slice(6, 8), 16) / 255,
        ];
      }
      m = /^rgba?\(([^)]+)\)$/.exec(s);
      if (m) {
        const parts = m[1].split(",").map((p) => p.trim());
        if (parts.length === 3 || parts.length === 4) {
          const r = parseInt(parts[0], 10);
          const g = parseInt(parts[1], 10);
          const b = parseInt(parts[2], 10);
          const a = parts.length === 4 ? parseFloat(parts[3]) : 1;
          if (
            [r, g, b].every((v) => !isNaN(v) && v >= 0 && v <= 255) &&
            !isNaN(a) && a >= 0 && a <= 1
          ) {
            return [r, g, b, a];
          }
        }
        return null;
      }
      const named = NAMED_COLORS[s];
      if (named) return [named[0], named[1], named[2], 1];
      return null;
    };
    const formatCssColor = (rgba: [number, number, number, number]): string => {
      const [r, g, b, a] = rgba;
      if (a === 1) {
        const hex = (n: number) => n.toString(16).padStart(2, "0");
        return "#" + hex(r) + hex(g) + hex(b);
      }
      return `rgba(${r}, ${g}, ${b}, ${a})`;
    };
    const makeColorAccessor = (initial: string) => {
      let current = initial;
      return {
        get(): string { return current; },
        set(v: unknown) {
          const parsed = parseCssColor(v);
          if (parsed) current = formatCssColor(parsed);
        },
      };
    };
    proto.getContext = function (type: string) {
      if (type !== "2d") return null;
      const fillAccessor = makeColorAccessor("#000000");
      const strokeAccessor = makeColorAccessor("#000000");
      const ctx: any = {
        lineWidth: 1,
        canvas: this,
        save() { /* no-op */ },
        restore() { /* no-op */ },
        scale() { /* no-op */ },
        translate() { /* no-op */ },
        rotate() { /* no-op */ },
        beginPath() { /* no-op */ },
        closePath() { /* no-op */ },
        moveTo() { /* no-op */ },
        lineTo() { /* no-op */ },
        bezierCurveTo() { /* no-op */ },
        quadraticCurveTo() { /* no-op */ },
        arc() { /* no-op */ },
        rect() { /* no-op */ },
        fill() { /* no-op */ },
        stroke() { /* no-op */ },
        fillRect() { /* no-op */ },
        strokeRect() { /* no-op */ },
        clearRect() { /* no-op */ },
        drawImage() { /* no-op */ },
        getImageData() { return { data: new Uint8ClampedArray(4) }; },
        putImageData() { /* no-op */ },
        createImageData() { return { data: new Uint8ClampedArray(4) }; },
        setTransform() { /* no-op */ },
        getTransform() { return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }; },
        measureText() { return { width: 0 }; },
      };
      Object.defineProperty(ctx, "fillStyle", {
        configurable: true,
        enumerable: true,
        get: fillAccessor.get,
        set: fillAccessor.set,
      });
      Object.defineProperty(ctx, "strokeStyle", {
        configurable: true,
        enumerable: true,
        get: strokeAccessor.get,
        set: strokeAccessor.set,
      });
      return ctx;
    };
    proto.toDataURL = function (type?: string) {
      const t = typeof type === "string" && type.length > 0 ? type : "image/png";
      return `data:${t};base64,`;
    };
    proto.__sv_getContext_stubbed = true;
  }
}

// ---------------------------------------------------------------------------
// Global equality tester: ignore observable-array function overrides.
// ---------------------------------------------------------------------------
// `Base.createNewArray` overrides `push`/`pop`/`shift`/`unshift`/`splice` as
// own enumerable function properties on the array. Vitest's default `toEqual`
// walks own enumerable string keys and would see those mismatched against a
// plain `[1, 2]` literal -- failing the assertion, then formatting a diff
// that recursively serializes the whole Survey/Panel/Question object graph
// (with cycles), which can blow the worker heap into the multi-GB range.
//
// Register a global equality tester so `toEqual` on arrays compares strictly
// by indexed elements (ignoring own non-index function-typed overrides).
// This restores the semantics QUnit's `assert.deepEqual` (and the legacy
// `toEqualValues` matcher) provided.
expect.addEqualityTesters([
  function arrayValuesEqual(a: unknown, b: unknown, customTesters: unknown[]) {
    const aIsArr = Array.isArray(a);
    const bIsArr = Array.isArray(b);
    if (!aIsArr && !bIsArr) return undefined;
    if (!aIsArr || !bIsArr) return false;
    if ((a as unknown[]).length !== (b as unknown[]).length) return false;
    for (let i = 0; i < (a as unknown[]).length; i++) {
      if (!(this as any).equals((a as unknown[])[i], (b as unknown[])[i], customTesters as never)) {
        return false;
      }
    }
    return true;
  },
]);

// ---------------------------------------------------------------------------
// A failed assertion on a model object: no deep comparison, no print of the survey.
// ---------------------------------------------------------------------------
// A failed `toBe` runs a deep comparison to suggest `toEqual`, and every failed
// assertion keeps `actual` and `expected`, which Vitest prints and diffs. A model
// object reaches the whole survey, so a failed `expect(row).toBe(otherRow)` ended
// in a stack overflow in `arrayValuesEqual` above, and a failed
// `expect(matrix.renderedTable).toBe(other)` ran the worker out of memory, which
// hid the real failure. For a model value, or an array that holds one, `toBe`
// compares with `Object.is` only, and a failed assertion carries the class name
// instead of the object. "Model" is `Base` or `QuestionRecordItem`: a matrix row
// is not a `Base`. A failed `toEqual` is covered too: its deep comparison stops at
// the first difference, and the print was what ran out of memory. The `toBe`
// replacement runs outside Vitest's soft wrapper, so `expect.soft(model).toBe(...)`
// fails at once, as `expect` does; survey-core tests do not use `expect.soft`.
const isModel = (value: any): boolean => value instanceof Base || value instanceof QuestionRecordItem;
const isModelValue = (value: any): boolean => isModel(value) || (Array.isArray(value) && value.some(isModel));
const getModelText = (value: any): string => {
  if (Array.isArray(value)) return "array of " + value.length + " items";
  return isModel(value) ? value.constructor.name : String(value);
};
// The setup runs again for each test file while chai stays loaded (isolate: false), so the methods
// are replaced once, and they read the checks of the latest run.
const modelGuard: any = (<any>chai.Assertion).__sv_modelGuard || ((<any>chai.Assertion).__sv_modelGuard = {});
modelGuard.isModelValue = isModelValue;
modelGuard.getModelText = getModelText;
if (!modelGuard.isInstalled) {
  modelGuard.isInstalled = true;
  chai.use((api: any, utils: any) => {
    utils.overwriteMethod(api.Assertion.prototype, "toBe", (toBe: any) => function (this: any, expected: any) {
      const actual = utils.flag(this, "object");
      if (!modelGuard.isModelValue(actual) && !modelGuard.isModelValue(expected)) return toBe.call(this, expected);
      this.assert(Object.is(actual, expected), "expected the same object", "expected another object",
        modelGuard.getModelText(expected), modelGuard.getModelText(actual), false);
    });
    const assert = api.Assertion.prototype.assert;
    api.Assertion.prototype.assert = function (...args: Array<any>) {
      const actual = args.length > 4 ? args[4] : utils.flag(this, "object");
      // utils.test applies the "not" flag: a passing expression fails a negated assertion.
      if (utils.test(this, args) || (!modelGuard.isModelValue(actual) && !modelGuard.isModelValue(args[3]))) return assert.apply(this, args);
      return assert.call(this, args[0], args[1], args[2], modelGuard.getModelText(args[3]), modelGuard.getModelText(actual), false);
    };
  });
}

// ---------------------------------------------------------------------------
// Generalizable singleton cleanup.
// ---------------------------------------------------------------------------
// QUnit tests historically called `ComponentCollection.Instance.clear()` (and
// similar resets) on the trailing line of every test that mutated a singleton.
// When an assertion failed before that line, the cleanup was skipped and the
// next test inherited the leaked state. QUnit hid this because it isolates
// per-module differently; Vitest runs all tests in a file sequentially in the
// same V8 isolate, so leaks propagate.
//
// To make conversion safe AND deterministic, this `afterEach` resets every
// known global singleton after every test, regardless of pass/fail. Tests no
// longer need to call `.clear()` themselves -- the codemod strips trailing
// `.clear()` lines for the same reason.
//
// To register a new singleton for cleanup, add a reset call below.
// settings.environment: tests in popuptests / svgRegistryTests swap
// `settings.environment` to point `root` at a detached shadow root. They
// restore it at the end of the test, but the restore captures whatever
// `document` was the live global at that moment.
//
// Vitest re-creates the jsdom realm for every test file while the module
// graph stays shared by the worker, so the `settings` singleton imported
// once at worker start retains an `environment.root` that points at the
// *previous* file's now-stale `document`. In a later
// file, `instanceof Document` checks on that stale root fail, breaking
// `getRootNode()` and `DragDropDOMAdapter.documentOrShadowRoot`.
//
// Re-anchor `environment.root` / `rootElement` / `popupMountContainer` to
// the live `document` whenever they have drifted away from it.
function __sv_reanchorEnvironment() {
  const __envRoot: any = (settings as any).environment?.root;
  const __live = (globalThis as any).document;
  if (__live && __envRoot !== __live &&
      !(typeof ShadowRoot !== "undefined" && __envRoot instanceof ShadowRoot &&
        (__envRoot as any).host && (__envRoot as any).host.isConnected)) {
    (settings as any).environment = {
      ...(settings as any).environment,
      root: __live,
      rootElement: __live.body,
      popupMountContainer: __live.body,
    };
  }
}
// Now for the first test of this file, and after each test for the swaps above.
__sv_reanchorEnvironment();

// A test file must leave the module registries as it found them: the worker keeps them for its
// later files. beforeAll runs after the test file is imported, so registrations made at import
// time are in the snapshot. This afterAll is registered first, and with sequence.hooks "stack"
// afterAll hooks run in reverse order, so it runs last: its error fails the file and skips
// neither restoreSettings() nor the cache drop below.
function getRegistries(): { [name: string]: Array<string> } {
  const renderersHash = (RendererFactory.Instance as any).renderersHash;
  const renderers: Array<string> = [];
  Object.keys(renderersHash).forEach(type => Object.keys(renderersHash[type]).forEach(renderAs => renderers.push(type + "." + renderAs)));
  const locales = surveyLocalization.locales;
  return {
    "FunctionFactory": FunctionFactory.Instance.getAll(),
    "ElementFactory": ElementFactory.Instance.getAllTypes(),
    "RendererFactory": renderers,
    "CustomWidgetCollection": CustomWidgetCollection.Instance.widgets.map(widget => widget.name),
    "surveyLocalization.locales": Object.keys(locales).map(loc => loc + " (" + Object.keys(locales[loc]).length + " strings)"),
    "surveyLocalization.supportedLocales": [JSON.stringify(surveyLocalization.supportedLocales)],
    "surveyLocalization.currentLocale": [JSON.stringify(surveyLocalization.currentLocale)],
  };
}
let __registriesAtStart: { [name: string]: Array<string> };
let __resizeObserverAtStart: any;
beforeAll(() => {
  __registriesAtStart = getRegistries();
  // Files under "@vitest-environment node" (tests/interview) have no window.
  __resizeObserverAtStart = (globalThis as any).window?.ResizeObserver;
});
afterAll(() => {
  const registries = getRegistries();
  const errors: Array<string> = [];
  Object.keys(__registriesAtStart).forEach(name => {
    const extra = registries[name].filter(entry => __registriesAtStart[name].indexOf(entry) < 0);
    const missing = __registriesAtStart[name].filter(entry => registries[name].indexOf(entry) < 0);
    if (extra.length > 0 || missing.length > 0) {
      errors.push(name + ": extra [" + extra.join(", ") + "], missing [" + missing.join(", ") + "]");
    }
  });
  if ((globalThis as any).window?.ResizeObserver !== __resizeObserverAtStart) errors.push("window.ResizeObserver: replaced");
  if (errors.length > 0) {
    throw new Error("The test file changed state that the next test files share. Restore it in the test:\n" + errors.join("\n"));
  }
});

const __defaultLocale = surveyLocalization.defaultLocale;
afterAll(() => restoreSettings());
// With isolate: false, Vitest 2 runs this file again for each test file: it deletes it from the
// worker's module cache by its setupFiles path, then imports it. On Windows that path always has
// an upper-case drive letter (C:), while the cache key keeps the case of the shell's cwd. From a
// c:\ cwd (a VS Code terminal) the delete misses, this file runs only for a worker's first test
// file, and later files get none of the resets and polyfills here. So drop our own cache entry,
// whatever its case.
afterAll(() => {
  const worker = (globalThis as any).__vitest_worker__;
  const cache: Map<string, unknown> | undefined = worker?.moduleCache;
  if (!cache) return;
  const setupFiles = (worker.config?.setupFiles || []).map((f: string) => f.replace(/\\/g, "/").toLowerCase());
  for (const key of Array.from(cache.keys())) {
    if (setupFiles.indexOf(key.toLowerCase()) > -1) cache.delete(key);
  }
});
afterEach(() => {
  // Tests install fake timers and restore real ones at the end of their body; a failed
  // expect skips that line and would leave fake timers to every later test in the worker.
  if (vi.isFakeTimers()) vi.useRealTimers();
  // ComponentCollection: registered custom question types (including internal:true)
  ComponentCollection.Instance.clear(true);
  // surveyLocalization: tests sometimes flip the default locale
  surveyLocalization.defaultLocale = __defaultLocale;
  // settings: re-apply our test defaults in case a test mutated them
  settings.animationEnabled = false;
  settings.animation.respectReducedMotion = true;
  settings.dropdownSearchDelay = 0;
  if (typeof (globalThis as any).__setMatchMedia === "function") {
    (globalThis as any).__setMatchMedia(reducedMotionMediaQuery, false);
  }
  __sv_reanchorEnvironment();
  if (windowSize) Object.assign(window, windowSize);
  // Re-install jsdom polyfills if a test replaced `window.getComputedStyle`
  // (common pattern: `window.getComputedStyle = () => ({...})` without a
  // try/finally restore), so such a leak does not fail unrelated tests.
  __sv_installGetComputedStylePolyfills();
});
