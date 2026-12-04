import { IAction } from "../src/actions/action";
import { defaultListCss } from "../src/list";
import { doKey2ClickDown, doKey2ClickUp } from "../src/utils/key2click";
import { sanitizeEditableContent, getSafeUrl, isBase64URL } from "../src/utils/dom-utils";
import { configConfirmDialog } from "../src/utils/confirm-dialog";
import { compareArrays, mulberry32, mergeValues, mergeObjects, isProtoKey, isPlainObject, copyPlainValue } from "../src/utils/utils";
import { setPropertiesOnElementForAnimation, cleanHtmlElementAfterAnimation } from "../src/utils/animation-dom";
import { getRootNode, getActiveElement } from "../src/utils/dom-utils";
import { mouseInfo, detectMouseSupport, MatchMediaMethod, calculateIsTablet } from "../src/utils/devices";
import { PopupBaseViewModel } from "../src/popup-view-model";
import { PopupModel } from "../src/popup";
import { AnimationBoolean, AnimationGroup, AnimationGroupUtils, AnimationPropertyUtils, AnimationTab, AnimationUtils, IAnimationConsumer, IAnimationGroupConsumer } from "../src/utils/animation";
import { createBoxShadow, parseBoxShadow } from "../src/utils/shadow-effects";
import { Base } from "../src/base";
import { EventBase } from "../src/event";
import { getValueByPath, setValueByPath } from "../src/nested-data/data-object-utils";

import { describe, test, expect, vi, afterEach } from "vitest";
function checkSanitizer(element, text, selectionNodeIndex, selectionStart, cleanLineBreaks = true) {
  element.innerHTML = text;
  const selection = document.getSelection();
  let range = document.createRange();
  if (selectionNodeIndex >= 0) {
    range.setStart(element.childNodes[selectionNodeIndex], selectionStart);
  }
  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);
  sanitizeEditableContent(element, cleanLineBreaks);
  range = document.getSelection().getRangeAt(0);
  if (element.childNodes.length > 0) range.setStart(element.childNodes[0], 0);
  return {
    text: element.innerHTML,
    plainText: element.innerText,
    position: selection?.toString().length,
    offset: range.endOffset,
    nodeText: range.endContainer.textContent
  };
}
test("utils: sanitizer", () => {
  var element: HTMLSpanElement = document.createElement("span");
  document.body.appendChild(element);
  element.contentEditable = "true";
  element.focus();

  var res = checkSanitizer(element, "sometext", 0, 2);
  expect(res.text).toBe("sometext");
  expect(res.offset).toBe(2);

  var res = checkSanitizer(element, "some<br/>text", 0, 2);
  expect(res.text).toBe("sometext");
  expect(res.offset).toBe(2);

  var res = checkSanitizer(element, "sometex<b>t</b>", 1, 1);
  expect(res.text).toBe("sometext");
  expect(res.offset).toBe(8);

  var res = checkSanitizer(element, "some<b>t</b>ext", 2, 1);
  expect(res.text).toBe("sometext");
  expect(res.offset).toBe(6);

  var res = checkSanitizer(element, "", -1, 0);
  expect(res.text).toBe("");
  expect(res.offset).toBe(0);

  element.remove();
});

test("utils: sanitizer with linebreaks", () => {
  var element: HTMLSpanElement = document.createElement("span");
  document.body.appendChild(element);
  element.contentEditable = "true";

  var res = checkSanitizer(element, "some<br/>text", 0, 2, false);
  expect(res.plainText).toBe("some\ntext");
  expect(res.offset).toBe(2);
  expect(res.nodeText).toBe("some");

  var res = checkSanitizer(element, "some<br/>text<br/><br/>", 3, 0, false);
  expect(res.plainText).toBe("some\ntext\n\n");
  expect(res.position).toBe(10);

  var res = checkSanitizer(element, "some<br/>text<br/>and more", 2, 3, false);
  expect(res.plainText).toBe("some\ntext\nand more");
  expect(res.offset).toBe(3);
  expect(res.nodeText).toBe("text");

  element.remove();
});

test("utils: sanitizer with grapheme clusters", () => {
  var element: HTMLSpanElement = document.createElement("span");
  document.body.appendChild(element);
  element.contentEditable = "true";

  var res = checkSanitizer(element, "พุธ", 0, 2, false); // eslint-disable-line surveyjs/eslint-plugin-i18n/only-english-or-code
  expect(res.plainText.length).toBe(3);
  expect(res.plainText).toBe("พุธ");// eslint-disable-line surveyjs/eslint-plugin-i18n/only-english-or-code
  expect(res.offset).toBe(2);
  expect(res.nodeText).toBe("พุธ"); // eslint-disable-line surveyjs/eslint-plugin-i18n/only-english-or-code

  var res = checkSanitizer(element, "sพุธe", 0, 3, false); // eslint-disable-line surveyjs/eslint-plugin-i18n/only-english-or-code
  expect(res.plainText.length).toBe(5);
  expect(res.plainText).toBe("sพุธe"); // eslint-disable-line surveyjs/eslint-plugin-i18n/only-english-or-code
  expect(res.offset).toBe(3);
  expect(res.nodeText).toBe("sพุธe"); // eslint-disable-line surveyjs/eslint-plugin-i18n/only-english-or-code

  var res = checkSanitizer(element, "พุธs<br/>พุธe", 2, 2, false); // eslint-disable-line surveyjs/eslint-plugin-i18n/only-english-or-code
  expect(res.plainText).toBe("พุธs\nพุธe"); // eslint-disable-line surveyjs/eslint-plugin-i18n/only-english-or-code
  expect(res.offset).toBe(2);
  expect(res.nodeText).toBe("พุธe"); // eslint-disable-line surveyjs/eslint-plugin-i18n/only-english-or-code

  element.remove();
});

import { createIActionArray, createListContainerHtmlElement } from "./test-helpers";

test("utils: keytoclick - skip UP if there was no DOWN", () => {
  var clicked = false;
  var event = {
    keyCode: 13,
    target: { click: () => { clicked = true; } },
    preventDefault: () => { }
  };

  doKey2ClickUp(event as any);
  expect(clicked).toBeTruthy();
  clicked = false;
  doKey2ClickDown(event as any);
  doKey2ClickUp(event as any);
  expect(clicked).toBeTruthy();
  clicked = false;

  doKey2ClickUp(event as any, undefined);
  expect(clicked).toBeTruthy();
  clicked = false;
  doKey2ClickDown(event as any, undefined);
  doKey2ClickUp(event as any, undefined);
  expect(clicked).toBeTruthy();
  clicked = false;

  var options = {};
  doKey2ClickUp(event as any, options);
  expect(clicked).toBeFalsy();
  doKey2ClickDown(event as any, options);
  doKey2ClickUp(event as any, options);
  expect(clicked).toBeTruthy();
});

test("utils: keytoclick - support tab keyup", () => {
  var classAdded = "";
  var event = {
    keyCode: 9,
    target: {
      classList: {
        contains: () => false,
        add: (cl) => classAdded = cl
      }
    },
    preventDefault: () => { }
  };

  var options = {};
  doKey2ClickUp(event as any, options);
  expect(classAdded).toBe("sv-focused--by-key");
});

test("utils: devices: isTouch", () => {
  mouseInfo.hasMouse = true;
  expect(mouseInfo.isTouch, "isTouch, #1").toBe(false);
  mouseInfo.hasMouse = false;
  const hasTouchEvent = mouseInfo.hasTouchEvent;
  expect(mouseInfo.isTouch, "isTouch, #2. hasTouch in window: " + hasTouchEvent).toBe(hasTouchEvent);
  if (!hasTouchEvent) {
    window["ontouchstart"] = () => { };
  }
  mouseInfo.hasMouse = true;
  expect(mouseInfo.isTouch, "isTouch, #3").toBe(false);
  mouseInfo.hasMouse = false;
  expect(mouseInfo.isTouch, "isTouch, #4").toBe(true);
  mouseInfo.hasMouse = true;
  if (!hasTouchEvent) {
    window["ontouchstart"] = undefined;
  }
});

test("utils: devices: detectMouseSupport", () => {
  let result;

  let matchMediaFunction: MatchMediaMethod = null;
  result = detectMouseSupport(matchMediaFunction);
  expect(result, "no matchMedia function").toBe(false);

  matchMediaFunction = ()=> { return null; };
  result = detectMouseSupport(matchMediaFunction);
  expect(result, "matchMedia might return null at some environments").toBe(false);

  matchMediaFunction = (query:string) => {
    if (query === "(pointer:fine)") return { matches: true };
    return { matches: false };
  };
  result = detectMouseSupport(matchMediaFunction);
  expect(result, "matchMedia pointer:fine").toBe(true);

  matchMediaFunction = (query:string) => {
    if (query === "(pointer:fine)") return { matches: false };
    if (query === "(any-hover:hover)") return { matches: true };
    return { matches: false };
  };
  result = detectMouseSupport(matchMediaFunction);
  expect(result, "matchMedia any-hover:hover").toBe(true);
});

test("utils: configConfirmDialog", () => {
  const popupViewModel = new PopupBaseViewModel(new PopupModel("", undefined));
  configConfirmDialog(popupViewModel);
  expect(popupViewModel.width).toBe("min-content");
});

test("Test animation utils: getAnimationsCount", () => {
  const animationUtils = new AnimationPropertyUtils();
  const element = document.createElement("div");
  document.body.appendChild(element);
  try {
    expect(animationUtils["getAnimationsCount"](element)).toBe(0);
    element.style.animationName = "animation1, animation2";
    expect(animationUtils["getAnimationsCount"](element)).toBe(2);
    element.style.animationName = "animation1";
    expect(animationUtils["getAnimationsCount"](element)).toBe(1);
  } finally {
    element.remove();
  }
});

test("Test animation utils: getAnimationDuration", () => {
  const animationUtils = new AnimationPropertyUtils();
  const element = document.createElement("div");
  document.body.appendChild(element);
  expect(animationUtils["getAnimationDuration"](element)).toBe(0);
  element.style.animationDuration = "5s, 3ms";
  expect(animationUtils["getAnimationDuration"](element)).toBe(5000);
  element.style.animationDuration = "3s";
  expect(animationUtils["getAnimationDuration"](element)).toBe(3000);

  element.style.animationDuration = "5s, 3ms, 2s";
  element.style.animationDelay = "4ms, 3s";
  expect(animationUtils["getAnimationDuration"](element)).toBe(5004);
  element.style.animationDuration = "5s, 3ms, 6s";
  element.style.animationDelay = "3ms, 1s";
  expect(animationUtils["getAnimationDuration"](element)).toBe(6003);
  element.remove();
});

test("Test animation utils: getAnimationDuration", () => {
  const animationUtils = new AnimationPropertyUtils();
  const element = document.createElement("div");
  document.body.appendChild(element);
  expect(animationUtils["getAnimationDuration"](element)).toBe(0);
  element.style.animationDuration = "5s, 3ms";
  expect(animationUtils["getAnimationDuration"](element)).toBe(5000);
  element.style.animationDuration = "3s";
  expect(animationUtils["getAnimationDuration"](element)).toBe(3000);

  element.style.animationDuration = "5s, 3ms, 2s";
  element.style.animationDelay = "4ms, 3s";
  expect(animationUtils["getAnimationDuration"](element)).toBe(5004);
  element.style.animationDuration = "5s, 3ms, 6s";
  element.style.animationDelay = "3ms, 1s";
  expect(animationUtils["getAnimationDuration"](element)).toBe(6003);
  element.remove();
});

test("Test animation utils: onAnimationEnd", () => {
  vi.useFakeTimers();
  try {
    const animationUtils = new AnimationUtils();
    const element = document.createElement("div");
    document.body.appendChild(element);
    let log = "";
    animationUtils["onAnimationEnd"](element, () => {
      log += "->updated";
    }, { } as any);
    expect(log).toBe("->updated");
    expect(animationUtils["cancelQueue"].length == 0).toBeTruthy();
    element.style.animationName = "animation1, animation2";
    element.style.animationDuration = "1s";
    log = "";
    animationUtils["onAnimationEnd"](element, () => {
      log += "->updated";
    }, { } as any);
    expect(log).toBe("");
    element.dispatchEvent(new AnimationEvent("animationend"));
    expect(log).toBe("");
    element.dispatchEvent(new AnimationEvent("animationend"));
    expect(log).toBe("->updated");
    expect(animationUtils["cancelQueue"].length == 0).toBeTruthy();

    element.style.animationName = "animation1";
    element.style.animationDuration = "1s";
    log = "";
    animationUtils["onAnimationEnd"](element, () => {
      log += "->updated";
    }, { } as any);
    expect(log).toBe("");
    element.dispatchEvent(new AnimationEvent("animationend"));
    expect(log).toBe("->updated");
    expect(animationUtils["cancelQueue"].length == 0).toBeTruthy();

    element.style.animationName = "animation1";
    element.style.animationDuration = "1ms";
    log = "";
    animationUtils["onAnimationEnd"](element, () => {
      log += "->updated";
    }, { } as any);
    expect(log).toBe("");
    animationUtils.cancel();
    expect(animationUtils["cancelQueue"].length == 0).toBeTruthy();

    element.style.animationName = "animation1";
    element.style.animationDuration = "1ms";
    log = "";
    animationUtils["onAnimationEnd"](element, () => {
      log += "->updated";
    }, { } as any);
    expect(log).toBe("");
    vi.advanceTimersByTime(11);
    expect(log).toBe("->updated");
    expect(animationUtils["cancelQueue"].length == 0).toBeTruthy();
    element.remove();
  } finally {
    vi.useRealTimers();
  }
});

test("Test animation utils: check cancel animation works correctly when mutliple animations applied", () => {
  const animationUtils = new AnimationUtils();
  const element = document.createElement("div");
  element.style.animationName = "animation1, animation2";
  element.style.animationDuration = "1s";
  document.body.appendChild(element);
  try {
    let log = "";

    animationUtils["onAnimationEnd"](element, () => {
      log += "->updated1";
    }, { } as any);

    animationUtils["onAnimationEnd"](element, () => {
      log += "->updated2";
    }, { } as any);

    animationUtils["onAnimationEnd"](element, () => {
      log += "->updated3";
    }, { } as any);

    expect(log).toBe("");
    animationUtils.cancel();
    expect(log).toBe("->updated1->updated2->updated3");
    expect(animationUtils["cancelQueue"].length == 0).toBeTruthy();
  } finally {
    element.remove();
  }
});

test("Test animation utils: enter animation", () => {
  const oldRequestAnimationFrame = window.requestAnimationFrame;
  window.requestAnimationFrame = ((cb) => cb()) as any;
  const animationUtils = new AnimationPropertyUtils();
  const htmlElement = document.createElement("div");
  htmlElement.style.animationName = "animation1";
  htmlElement.style.animationDuration = "1s";
  document.body.appendChild(htmlElement);
  try {
    let log = "";
    const animationOptions: IAnimationConsumer = {
      getRerenderEvent: () => new EventBase(),
      getLeaveOptions() {
        return {} as any;
      },
      isAnimationEnabled() {
        return true;
      },
      getAnimatedElement() {
        return htmlElement;
      },
      getEnterOptions() {
        return {
          onAfterRunAnimation: (element) => {
            expect(element).toBe(element);
            log += "->afterRunAnimation";
          },
          onBeforeRunAnimation: (element) => {
            expect(element).toBe(element);
            log += "->beforeRunAnimation";
          },
          cssClass: "enter"
        };
      }
    };
    animationUtils.onEnter(animationOptions);
    expect(log).toBe("->beforeRunAnimation");
    expect(htmlElement.classList.contains("enter")).toBeTruthy();
    htmlElement.dispatchEvent(new AnimationEvent("animationend"));
    expect(log).toBe("->beforeRunAnimation->afterRunAnimation");
    expect(htmlElement.classList.contains("enter")).toBeFalsy();
  } finally {
    htmlElement.remove();
    window.requestAnimationFrame = oldRequestAnimationFrame;
  }
});

test("Test animation utils: leave animation", () => {
  vi.useFakeTimers();
  const oldRequestAnimationFrame = window.requestAnimationFrame;
  window.requestAnimationFrame = (cb) => setTimeout(cb) as any;
  try {
    const animationUtils = new AnimationPropertyUtils();
    const htmlElement = document.createElement("div");
    htmlElement.style.animationName = "animation1";
    htmlElement.style.animationDuration = "1s";
    document.body.appendChild(htmlElement);
    let log = "";
    const animationOptions: IAnimationConsumer = {
      getRerenderEvent: () => new EventBase(),
      getLeaveOptions() {
        return {
          onAfterRunAnimation: (element) => {
            expect(element).toBe(element);
            log += "->afterRunAnimation";
          },
          onBeforeRunAnimation: (element) => {
            expect(element).toBe(element);
            log += "->beforeRunAnimation";
          },
          cssClass: "leave"
        };
      },
      isAnimationEnabled() {
        return true;
      },
      getAnimatedElement() {
        return htmlElement;
      },
      getEnterOptions() {
        return {} as any;
      }
    };
    animationUtils.onLeave(animationOptions, () => {
      log += "->updated";
    },);
    expect(log).toBe("->beforeRunAnimation");
    expect(htmlElement.classList.contains("leave")).toBeTruthy();
    htmlElement.dispatchEvent(new AnimationEvent("animationend"));
    expect(log).toBe("->beforeRunAnimation->updated");
    expect(htmlElement.classList.contains("leave")).toBeTruthy();
    vi.advanceTimersToNextTimer();
    vi.advanceTimersToNextTimer();
    expect(htmlElement.classList.contains("leave")).toBeFalsy();
    expect(log).toBe("->beforeRunAnimation->updated->afterRunAnimation");
    htmlElement.remove();
  } finally {
    window.requestAnimationFrame = oldRequestAnimationFrame;
    vi.useRealTimers();
  }
});

test("Test animation utils: group enter animation", () => {
  const oldRequestAnimationFrame = window.requestAnimationFrame;
  window.requestAnimationFrame = ((cb) => cb()) as any;
  const animationUtils = new AnimationGroupUtils<number>();
  const elements = [0, 1, 2];
  const htmlElements = elements.map(() => {
    const element = document.createElement("div");
    element.style.animationName = "animation1";
    element.style.animationDuration = "1s";
    document.body.appendChild(element);
    return element;
  });
  let log = "";
  const animationOptions: IAnimationGroupConsumer<number> = {
    getRerenderEvent: () => new EventBase(),
    getEnterOptions(i) {
      return {
        onAfterRunAnimation: (element) => {
          expect(element).toBe(element);
          log += "->afterRunAnimation_" + i;
        },
        onBeforeRunAnimation: (element) => {
          expect(element).toBe(element);
          log += "->beforeRunAnimation_" + i;
        },
        cssClass: "enter_" + i
      };
    },
    getLeaveOptions() {
      return {} as any;
    },
    isAnimationEnabled() {
      return true;
    },
    getAnimatedElement(i) {
      return htmlElements[i];
    }
  };
  animationUtils.runGroupAnimation(animationOptions, [0, 1, 2], [], []);
  expect(log).toBe("->beforeRunAnimation_0->beforeRunAnimation_1->beforeRunAnimation_2");
  expect(htmlElements[0].classList.contains("enter_0")).toBeTruthy();
  expect(htmlElements[1].classList.contains("enter_1")).toBeTruthy();
  expect(htmlElements[2].classList.contains("enter_2")).toBeTruthy();

  log = "";
  htmlElements[0].dispatchEvent(new AnimationEvent("animationend"));
  htmlElements[1].dispatchEvent(new AnimationEvent("animationend"));
  htmlElements[2].dispatchEvent(new AnimationEvent("animationend"));

  expect(log).toBe("->afterRunAnimation_0->afterRunAnimation_1->afterRunAnimation_2");
  expect(htmlElements[0].classList.contains("enter_0")).toBeFalsy();
  expect(htmlElements[1].classList.contains("enter_1")).toBeFalsy();
  expect(htmlElements[2].classList.contains("enter_2")).toBeFalsy();

  htmlElements.forEach(el => el.remove());
  window.requestAnimationFrame = oldRequestAnimationFrame;
});

test("Test animation utils: group leave animation", () => {
  vi.useFakeTimers();
  const oldRequestAnimationFrame = window.requestAnimationFrame;
  window.requestAnimationFrame = (cb) => setTimeout(cb) as any;
  try {
    const animationUtils = new AnimationGroupUtils<number>();
    const elements = [0, 1, 2];
    const htmlElements = elements.map(() => {
      const element = document.createElement("div");
      element.style.animationName = "animation1";
      element.style.animationDuration = "1s";
      document.body.appendChild(element);
      return element;
    });
    let log = "";
    const animationOptions: IAnimationGroupConsumer<number> = {
      getRerenderEvent: () => new EventBase(),
      getLeaveOptions(i) {
        {
          return {
            onAfterRunAnimation: (element) => {
              expect(element).toBe(element);
              log += "->afterRunAnimation_" + i;
            },
            onBeforeRunAnimation: (element) => {
              expect(element).toBe(element);
              log += "->beforeRunAnimation_" + i;
            },
            cssClass: "leave_" + i
          };
        }
      },
      isAnimationEnabled() {
        return true;
      },
      getAnimatedElement(i) {
        return htmlElements[i];
      }
    };
    animationUtils.runGroupAnimation(animationOptions, [], [0, 1, 2], [], () => {
      log += "->updated";
    });
    expect(log).toBe("->beforeRunAnimation_0->beforeRunAnimation_1->beforeRunAnimation_2");
    expect(htmlElements[0].classList.contains("leave_0")).toBeTruthy();
    expect(htmlElements[1].classList.contains("leave_1")).toBeTruthy();
    expect(htmlElements[2].classList.contains("leave_2")).toBeTruthy();
    log = "";
    htmlElements[0].dispatchEvent(new AnimationEvent("animationend"));
    htmlElements[1].dispatchEvent(new AnimationEvent("animationend"));
    htmlElements[2].dispatchEvent(new AnimationEvent("animationend"));
    expect(log).toBe("->updated");
    expect(htmlElements[0].classList.contains("leave_0")).toBeTruthy();
    expect(htmlElements[1].classList.contains("leave_1")).toBeTruthy();
    expect(htmlElements[2].classList.contains("leave_2")).toBeTruthy();
    log = "";
    vi.advanceTimersToNextTimer();
    vi.advanceTimersToNextTimer();
    expect(htmlElements[0].classList.contains("leave_0")).toBeFalsy();
    expect(htmlElements[1].classList.contains("leave_1")).toBeFalsy();
    expect(htmlElements[2].classList.contains("leave_2")).toBeFalsy();
    expect(log).toBe("->afterRunAnimation_0->afterRunAnimation_1->afterRunAnimation_2");
    htmlElements.forEach(el => el.remove());
  } finally {
    window.requestAnimationFrame = oldRequestAnimationFrame;
    vi.useRealTimers();
  }
});

test("Test animation property: boolean", () => {
  const oldRequestAnimationFrame = window.requestAnimationFrame;
  window.requestAnimationFrame = ((cb) => cb()) as any;
  let value: boolean = false;
  const element = document.createElement("div");
  element.style.animationName = "animation1";
  element.style.animationDuration = "1s";
  document.body.appendChild(element);
  try {
    let log = "";
    const rerenderEvent = new EventBase();
    const animation = new AnimationBoolean({
      getRerenderEvent: () => rerenderEvent as any,
      getEnterOptions: () => {
        return {
          onBeforeRunAnimation: () => {
            log += "->before-enter";
          },
          onAfterRunAnimation: () => {
            log += "->after-enter";
          },
          cssClass: "enter",
        };
      },
      isAnimationEnabled: () => {
        return true;
      },
      getAnimatedElement: () => {
        return element;
      },
      getLeaveOptions: () => {
        return {
          onBeforeRunAnimation: () => {
            log += "->before-leave";
          },
          onAfterRunAnimation: () => {
            log += "->after-leave";
          },
          cssClass: "leave"
        };
      }
    }, (val: boolean) => {
      value = val;
      log += `->updated: ${val}`;
    }, () => value);
    animation["_sync"](true);
    animation["animationOptions"].getRerenderEvent().fire(undefined as any, {});
    element.dispatchEvent(new AnimationEvent("animationend"));
    expect(log).toBe("->updated: true->before-enter->after-enter");

    log = "";
    animation["_sync"](false);
    element.dispatchEvent(new AnimationEvent("animationend"));
    expect(log).toBe("->before-leave->updated: false->after-leave");
  } finally {
    element.remove();
    window.requestAnimationFrame = oldRequestAnimationFrame;
  }
});
test("Test animation property: array", () => {
  const oldRequestAnimationFrame = window.requestAnimationFrame;
  window.requestAnimationFrame = ((cb) => cb()) as any;
  let elements = [0, 3];
  const htmlElements = [0, 1, 2, 3].map(() => {
    const element = document.createElement("div");
    element.style.animationName = "animation1";
    element.style.animationDuration = "1s";
    document.body.appendChild(element);
    return element;
  });
  try {
    let log = "";
    const rerenderEvent = new EventBase();
    const animation = new AnimationGroup<number>({
      getRerenderEvent: () => rerenderEvent as any,
      getEnterOptions: (i) => {
        return {
          onBeforeRunAnimation: () => {
            log += `->before-enter_${i}`;
          },
          onAfterRunAnimation: () => {
            log += `->after-enter_${i}`;
          },
          cssClass: "enter"
        };
      },
      isAnimationEnabled: () => {
        return true;
      },
      getAnimatedElement: (i) => {
        return htmlElements[i];
      },
      getLeaveOptions: (i) => {
        return {
          onBeforeRunAnimation: () => {
            log += `->before-leave_${i}`;
          },
          onAfterRunAnimation: () => {
            log += `->after-leave_${i}`;
          },
          cssClass: "leave"
        };
      }
    }, (val: Array<number>) => {
      elements = val;
      log += `->updated: ${val}`;
    }, () => elements);
    animation["_sync"]([0, 1, 2, 3]);
    animation["animationOptions"].getRerenderEvent().fire(undefined as any, {});
    htmlElements[1].dispatchEvent(new AnimationEvent("animationend"));
    htmlElements[2].dispatchEvent(new AnimationEvent("animationend"));
    expect(log).toBe("->updated: 0,1,2,3->before-enter_1->before-enter_2->after-enter_1->after-enter_2");

    log = "";
    animation["_sync"]([1, 2]);
    htmlElements[0].dispatchEvent(new AnimationEvent("animationend"));
    htmlElements[3].dispatchEvent(new AnimationEvent("animationend"));
    expect(log).toBe("->before-leave_0->before-leave_3->updated: 1,2->after-leave_0->after-leave_3");
  } finally {
    htmlElements.forEach(el => el.remove());
    window.requestAnimationFrame = oldRequestAnimationFrame;
  }
});

test("Test animation tab", () => {
  const oldRequestAnimationFrame = window.requestAnimationFrame;
  window.requestAnimationFrame = ((cb) => cb()) as any;
  let elements = [0];
  const htmlElements = [0, 1].map(() => {
    const element = document.createElement("div");
    element.style.animationName = "animation1";
    element.style.animationDuration = "1s";
    document.body.appendChild(element);
    return element;
  });
  try {
    let log = "";
    const rerenderEvent = new EventBase();
    const animation = new AnimationTab<number>({
      getRerenderEvent: () => rerenderEvent as any,
      getEnterOptions: (i) => {
        return {
          onBeforeRunAnimation: () => {
            log += `->before-enter_${i}`;
          },
          onAfterRunAnimation: () => {
            log += `->after-enter_${i}`;
          },
          cssClass: "enter"
        };
      },
      isAnimationEnabled: () => {
        return true;
      },
      getAnimatedElement: (i) => {
        return htmlElements[i];
      },
      getLeaveOptions: (i) => {
        return {
          onBeforeRunAnimation: () => {
            log += `->before-leave_${i}`;
          },
          onAfterRunAnimation: () => {
            log += `->after-leave_${i}`;
          },
          cssClass: "leave"
        };
      }
    }, (val: Array<number>) => {
      elements = val;
      log += `->updated: ${val}`;
    }, () => elements, (newValue: number[], oldValue: number[]) => {
      return ([] as number[]).concat(newValue, oldValue);
    },);
    animation["_sync"]([1]);
    expect(elements).toEqual([1, 0]);
    expect(log).toBe("->updated: 1,0");
    log = "";
    animation["animationOptions"].getRerenderEvent().fire(undefined as any, {});
    htmlElements[0].dispatchEvent(new AnimationEvent("animationend"));
    htmlElements[1].dispatchEvent(new AnimationEvent("animationend"));
    expect(log).toBe("->before-enter_1->before-leave_0->updated: 1->after-enter_1->after-leave_0");
    expect(elements).toEqual([1]);
    log = "";
    animation["_sync"]([0]);
    expect(elements).toEqual([0, 1]);
    expect(log).toBe("->updated: 0,1");
    log = "";
    animation["animationOptions"].getRerenderEvent().fire(undefined as any, {});
    htmlElements[0].dispatchEvent(new AnimationEvent("animationend"));
    htmlElements[1].dispatchEvent(new AnimationEvent("animationend"));
    expect(log).toBe("->before-enter_0->before-leave_1->updated: 0->after-enter_0->after-leave_1");
    expect(elements).toEqual([0]);
  } finally {
    htmlElements.forEach(el => el.remove());
    window.requestAnimationFrame = oldRequestAnimationFrame;
  }
});

test("Check onNextRender and cancel", () => {
  const oldRequestAnimationFrame = window.requestAnimationFrame;
  const oldCancelAnimationFrame = window.cancelAnimationFrame;
  let id = 0;
  let log = "";
  let latestCb;
  window.requestAnimationFrame = (cb: any) => {
    let rafId = ++id;
    latestCb = () => { log += `->running: ${id}`; cb(); };
    log += `->raf: ${rafId}`;
    return rafId;
  };
  window.cancelAnimationFrame = (id) => { log += `->canceled: ${id}`; };
  const animation = new AnimationUtils();
  animation["onNextRender"](() => {
    log += "->updated";
  });
  animation.cancel();
  expect(log).toBe("->raf: 1->updated->canceled: 1");
  id = 0;
  log = "";
  animation["onNextRender"](() => {
    log += "->updated";
  });
  latestCb();
  animation.cancel();
  expect(log).toBe("->raf: 1->running: 1->raf: 2->updated->canceled: 2");
  id = 0;
  log = "";
  animation["onNextRender"](() => {
    log += "->updated";
  });
  latestCb();
  latestCb();
  expect(log).toBe("->raf: 1->running: 1->raf: 2->running: 2->updated");
  log = "";
  animation.cancel();
  expect(log).toBe("");

  window.requestAnimationFrame = oldRequestAnimationFrame;
  window.cancelAnimationFrame = oldCancelAnimationFrame;
});

test("Test animation property: check latest update persists", () => {
  vi.useFakeTimers();
  try {
    let value: boolean = false;
    let animationEnabled = false;
    const animation = new AnimationBoolean({
      getRerenderEvent: () => new EventBase(),
      getEnterOptions: () => {
        return {
          cssClass: "enter",
        };
      },
      isAnimationEnabled: () => {
        return animationEnabled;
      },
      getAnimatedElement: () => {
        return undefined as any;
      },
      getLeaveOptions: () => {
        return {
          cssClass: "leave"
        };
      }
    }, (val: boolean) => {
      value = val;
    }, () => value);
    animationEnabled = true;
    animation.sync(true);
    animationEnabled = false;
    animation.sync(false);
    vi.advanceTimersToNextTimer();
    expect(value).toBeFalsy();
    animationEnabled = false;
    animation.sync(true);
    expect(value).toBeTruthy();
    animation.sync(false);
    vi.advanceTimersToNextTimer();
    expect(value).toBeFalsy();
  } finally {
    vi.useRealTimers();
  }
});

// VITEST-MIGRATION: MANUAL -- THROWS_SHAPE: contains assert.throws(...), manual rewrite required
/*
test("test compareArrays function", () => {
  let res: any = compareArrays([0, 1, 2, 3, 4], [5, 3, 6, 1, 7], (i) => i);
  expect(res.deletedItems).toEqual([0, 2, 4]);
  expect(res.addedItems).toEqual([5, 6, 7]);
  expect(res.reorderedItems).toEqual([{ item: 3, movedForward: false }, { item: 1, movedForward: true }]);
  expect(res.mergedItems).toEqual([5, 0, 3, 6, 2, 1, 7, 4]);

  res = compareArrays([0, 1, 2, 3, 4], [3, 1], (i) => i);
  expect(res.deletedItems).toEqual([0, 2, 4]);
  expect(res.addedItems).toEqual([]);
  expect(res.reorderedItems).toEqual([{ item: 3, movedForward: false }, { item: 1, movedForward: true }]);
  expect(res.mergedItems).toEqual([0, 3, 2, 1, 4]);

  res = compareArrays([1, 3], [5, 3, 6, 1, 7], (i) => i);
  expect(res.deletedItems).toEqual([]);
  expect(res.addedItems).toEqual([5, 6, 7]);
  expect(res.reorderedItems).toEqual([{ item: 3, movedForward: false }, { item: 1, movedForward: true }]);
  expect(res.mergedItems).toEqual([5, 3, 6, 1, 7]);

  res = compareArrays([0, 1, 2, 3, 4], [5, 1, 6, 3, 7], (i) => i);
  expect(res.deletedItems).toEqual([0, 2, 4]);
  expect(res.addedItems).toEqual([5, 6, 7]);
  expect(res.reorderedItems).toEqual([]);
  expect(res.mergedItems).toEqual([5, 0, 1, 6, 2, 3, 7, 4]);

  res = compareArrays([0, 1, 2, 3, 4], [], (i) => i);
  expect(res.deletedItems).toEqual([0, 1, 2, 3, 4]);
  expect(res.addedItems).toEqual([]);
  expect(res.reorderedItems).toEqual([]);
  expect(res.mergedItems).toEqual([0, 1, 2, 3, 4]);

  res = compareArrays([], [5, 1, 6, 3, 7], (i) => i);
  expect(res.deletedItems).toEqual([]);
  expect(res.addedItems).toEqual([5, 1, 6, 3, 7]);
  expect(res.reorderedItems).toEqual([]);
  expect(res.mergedItems).toEqual([5, 1, 6, 3, 7]);

  res = compareArrays([{ value: 0 }, { value: 1 }, { value: 2 }, { value: 3 }, { value: 4 }], [{ value: 5 }, { value: 3 }, { value: 6 }, { value: 1 }, { value: 7 }], (item) => item.value);
  expect(res.deletedItems).toEqual([{ value: 0 }, { value: 2 }, { value: 4 }]);
  expect(res.addedItems).toEqual([{ value: 5 }, { value: 6 }, { value: 7 }]);
  expect(res.reorderedItems).toEqual([{ item: { value: 3 }, movedForward: false }, { item: { value: 1 }, movedForward: true }]);
  expect(res.mergedItems).toEqual([{ value: 5 }, { value: 0 }, { value: 3 }, { value: 6 }, { value: 2 }, { value: 1 }, { value: 7 }, { value: 4 }]);

  res = compareArrays([{ value: 0 }, { value: 1 }, { value: 2 }, { value: 3 }, { value: 4 }], [{ value: 5 }, { value: 3 }, { value: 6 }, { value: 1 }, { value: 7 }], (item) => item);
  expect(res.deletedItems).toEqual([{ value: 0 }, { value: 1 }, { value: 2 }, { value: 3 }, { value: 4 }]);
  expect(res.addedItems).toEqual([{ value: 5 }, { value: 3 }, { value: 6 }, { value: 1 }, { value: 7 }]);
  expect(res.reorderedItems).toEqual([]);
  expect(res.mergedItems).toEqual([{ value: 5 }, { value: 3 }, { value: 6 }, { value: 1 }, { value: 7 }, { value: 0 }, { value: 1 }, { value: 2 }, { value: 3 }, { value: 4 }]);

  assert.throws(() => compareArrays([{ value: 0 }, { value: 0 }], [], (item) => item.value), new Error("keys must be unique"));
  assert.throws(() => compareArrays([], [{ value: 1 }, { value: 1 }], (item) => item.value), new Error("keys must be unique"));
});
*/

test("test onNextRender function", () => {
  let rerenderEvent = new EventBase();
  const animation = new AnimationBoolean({
    getRerenderEvent() {
      return rerenderEvent;
    }
  } as any, () => {}, () => undefined as any);

  let log = "";
  animation["onNextRender"](() => {
    log += "->callback";
  }, () => {
    log += "->cancelled";
  });
  expect(log).toBe("");
  rerenderEvent.fire(undefined, {});
  expect(log).toBe("->callback");
  expect(rerenderEvent.isEmpty).toBeTruthy();
  expect(!!animation["cancelCallback"]).toBeFalsy();

  log = "";
  animation["onNextRender"](() => {
    log += "->callback";
  }, () => {
    log += "->cancelled";
  });
  expect(log).toBe("");
  animation.cancel();
  expect(log).toBe("->cancelled");
  expect(rerenderEvent.isEmpty).toBeTruthy();
  expect(!!animation["cancelCallback"]).toBeFalsy();

  log = "";
  rerenderEvent = undefined as any;
  let latestRafCb: any;
  let rafId = 0;
  const oldRequestAnimationFrame = window.requestAnimationFrame;
  const oldCancelAnimationFrame = window.cancelAnimationFrame;
  window.requestAnimationFrame = ((cb) => {
    rafId++;
    latestRafCb = () => { log += `->running: ${rafId}`; cb(); };
    log += `->raf: ${rafId}`;
    return rafId;
  }) as any;
  window.cancelAnimationFrame = (() => {
    log += `->canceled raf: ${rafId}`;
  }) as any;

  animation["onNextRender"](() => {
    log += "->callback";
  }, () => {
    log += "->cancelled";
  });
  expect(log).toBe("->raf: 1");
  log = "";
  latestRafCb();
  expect(log).toBe("->running: 1->callback");
  expect(!!animation["cancelCallback"]).toBeFalsy();

  log = "";
  animation["onNextRender"](() => {
    log += "->callback";
  }, () => {
    log += "->cancelled";
  });
  expect(log).toBe("->raf: 2");
  log = "";
  animation.cancel();
  expect(log).toBe("->cancelled->canceled raf: 2");
  expect(!!animation["cancelCallback"]).toBeFalsy();

  window.requestAnimationFrame = oldRequestAnimationFrame;
  window.cancelAnimationFrame = oldCancelAnimationFrame;
});
test("check animation when rerendered event fired with isCanceled option", () => {
  const rerenderEvent = new EventBase<Base, any>();
  const htmlElement = document.createElement("div");
  let log = "";
  let value = false;
  const animation = new AnimationBoolean({
    getRerenderEvent() {
      return rerenderEvent;
    },
    isAnimationEnabled() {
      return true;
    },
    getEnterOptions() {
      log += "->getEnterOptions";
      return {} as any;
    },
    getLeaveOptions() {
      log += "->getEnterOptions";
      return {} as any;
    },
    getAnimatedElement() {
      return htmlElement;
    },
  }, (val) => {
    value = val;
    log += "->updated";
  }, () => value);

  expect(rerenderEvent.length).toBe(0);
  expect(log).toBe("");
  animation["_sync"](true);
  expect(rerenderEvent.length).toBe(1);
  rerenderEvent.fire(null as any, { isCancel: true });
  expect(log).toBe("->updated");
  expect(value).toBe(true);
});
test("getSafeUrl", () => {
  expect(getSafeUrl("https://surveyjs.io"), "https://surveyjs.io").toBe("https://surveyjs.io");
  expect(getSafeUrl("javascript:alert('1')"), "javascript:alert('1')").toBe("javascript%3Aalert('1')");
});

test("animation helper functions", () => {
  const el = document.createElement("div");
  setPropertiesOnElementForAnimation(el, { height: "200px", marginTop: "300px" });
  expect(el["__sv_created_properties"]).toEqual(["--animation-height", "--animation-margin-top"]);
  expect(el.style.getPropertyValue("--animation-height")).toBe("200px");
  expect(el.style.getPropertyValue("--animation-margin-top")).toBe("300px");
  cleanHtmlElementAfterAnimation(el);
  expect(el["__sv_created_properties"]).toBeUndefined();
  expect(el.style.getPropertyValue("--animation-height")).toBe("");
  expect(el.style.getPropertyValue("--animation-margin-top")).toBe("");
});

test("test isBase64", () => {
  expect(isBase64URL("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAIAQMAAAD+wSzIAAAABlBMVEX///+/v7+jQ3Y5AAAADklEQVQI12P4AIX8EAgALgAD/aNpbtEAAAAASUVORK5CYII")).toBeTruthy();
  expect(isBase64URL("data:image/jpg;base64,AAA")).toBeTruthy();
  expect(isBase64URL("data:image/jpeg;base64,UEsDBBQAAAAI")).toBeTruthy();
  expect(isBase64URL("data:image/jpeg;key=value;base64,UEsDBBQAAAAI")).toBeTruthy();
  expect(isBase64URL("data:image/jpeg;key=value,UEsDBBQAAAAI")).toBeTruthy();
  expect(isBase64URL("data:;base64;sdfgsdfgsdfasdfa=s,UEsDBBQAAAAI")).toBeTruthy();
  expect(isBase64URL("data:,UEsDBBQAAAAI")).toBeTruthy();
  expect(isBase64URL("data:image/jpeg;e,UEsDBBQAAAA")).toBeTruthy();
  expect(isBase64URL("data:image/png;base64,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")).toBeTruthy();

  expect(isBase64URL("data:image/jpeg;base64;UEsDBBQAAAA")).toBeFalsy();
  expect(isBase64URL("data:image/jpeg;,UEsDBBQAAAA")).toBeFalsy();
  expect(isBase64URL("data:image/jpeg;;,UEsDBBQAAAA")).toBeFalsy();
  expect(isBase64URL("data:image/jpeg;;e,UEsDBBQAAAA")).toBeFalsy();
  expect(isBase64URL("iVBORw0KGgoAAAANSUhEUgAAAAgAAAAIAQMAAAD+wSzIAAAABlBMVEX///+/v7+jQ3Y5AAAADklEQVQI12P4AIX8EAgALgAD/aNpbtEAAAAASUVORK5CYII")).toBeFalsy();
  expect(isBase64URL("image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAIAQMAAAD+wSzIAAAABlBMVEX///+/v7+jQ3Y5AAAADklEQVQI12P4AIX8EAgALgAD/aNpbtEAAAAASUVORK5CYII")).toBeFalsy();
  expect(isBase64URL("https://localhost:7777/image.jpg")).toBeFalsy();
});

test("calculateIsTablet function", () => {
  let result = calculateIsTablet(300, 300);
  expect(result).toBeFalsy();
  result = calculateIsTablet(300, 600);
  expect(result).toBeFalsy();
  result = calculateIsTablet(600, 300);
  expect(result).toBeFalsy();
  result = calculateIsTablet(600, 600);
  expect(result).toBeTruthy();
  result = calculateIsTablet(700, 600);
  expect(result).toBeTruthy();
  result = calculateIsTablet(700, 700);
  expect(result).toBeTruthy();
});

test("test getRootNode function", () => {
  const div = document.createElement("div");
  const shadowDiv = document.createElement("div");
  let res = getRootNode(div);
  expect(res, "detached node doesn't have rootNode").toBeNull();
  document.body.appendChild(div);
  res = getRootNode(div);
  expect(res, "document is rootNode").toBe(document);
  const shadowRoot = div.attachShadow({ mode: "open" });
  shadowRoot.appendChild(shadowDiv);
  res = getRootNode(shadowDiv);
  expect(res, "shadowRoot is rootNode").toBe(shadowRoot);
  document.body.removeChild(div);
});

test("test getActiveElement function", () => {
  const div = document.createElement("div");
  const shadowDiv = document.createElement("div");
  const input = document.createElement("input");
  const shadowInput = document.createElement("input");
  const shadowRoot = shadowDiv.attachShadow({ mode: "open" });
  shadowRoot.appendChild(shadowInput);
  div.appendChild(input);
  document.body.appendChild(div);
  document.body.appendChild(shadowDiv);

  let res = getActiveElement();
  expect(res, "no active element").toBe(document.body);

  input.focus();
  res = getActiveElement();
  expect(res, "div is active element").toBe(input);

  shadowInput.focus();
  res = getActiveElement();
  expect(res, "shadowDiv is active element").toBe(shadowInput);
  document.body.removeChild(div);
  document.body.removeChild(shadowDiv);
});

test("PRN generator: mulberry32", () => {

  let random = mulberry32(12345);
  expect(random()).toBe(0.9797282677609473);
  expect(random()).toBe(0.3067522644996643);
  expect(random()).toBe(0.484205421525985);
  expect(random()).toBe(0.817934412509203);

  random = mulberry32(123456);
  expect(random()).toBe(0.38233304349705577);
  expect(random()).toBe(0.7972629074938595);
  expect(random()).toBe(0.9965302373748273);
  expect(random()).toBe(0.16001168475486338);

  random = mulberry32(Number.MAX_SAFE_INTEGER);
  expect(random()).toBe(0.8964226141106337);
  expect(random()).toBe(0.04910933715291321);
  expect(random()).toBe(0.09994429117068648);
  expect(random()).toBe(0.7937536616809666);

  random = mulberry32(Number.MIN_SAFE_INTEGER);
  expect(random()).toBe(0.6270739405881613);
  expect(random()).toBe(0.002735721180215478);
  expect(random()).toBe(0.5274470399599522);
  expect(random()).toBe(0.9810509674716741);
});

test("Check createBoxShadow and parseBoxShadow functions", () => {
  let boxShadow = "1px 2px 3px 24px #673241";
  let parsedBoxShadow = parseBoxShadow(boxShadow);
  expect(parsedBoxShadow).toEqual([{
    blur: 3,
    x: 1,
    y: 2,
    spread: 24,
    isInset: false,
    color: "#673241"
  }]);
  let createdBoxShadow = createBoxShadow(parsedBoxShadow);
  expect(createdBoxShadow).toBe("1px 2px 3px 24px #673241");

  boxShadow = "2px 3px 4px 6px rgba(103, 50, 65, 0.75)";
  parsedBoxShadow = parseBoxShadow(boxShadow);
  expect(parsedBoxShadow).toEqual([{
    blur: 4,
    x: 2,
    y: 3,
    spread: 6,
    isInset: false,
    color: "rgba(103, 50, 65, 0.75)"
  }]);
  createdBoxShadow = createBoxShadow(parsedBoxShadow);
  expect(createdBoxShadow).toBe("2px 3px 4px 6px rgba(103, 50, 65, 0.75)");

  boxShadow = "color(srgb 0.0666667 0.0627451 0.0784314 / 0.1) 0px 0px 0px 1px";
  parsedBoxShadow = parseBoxShadow(boxShadow);
  expect(parsedBoxShadow).toEqual([{
    blur: 0,
    x: 0,
    y: 0,
    spread: 1,
    isInset: false,
    color: "color(srgb 0.0666667 0.0627451 0.0784314 / 0.1)"
  }]);

  boxShadow = "2px 3px 4px 6px rgba(from #673241 calc(75 * 1%))";
  parsedBoxShadow = parseBoxShadow(boxShadow);
  expect(parsedBoxShadow).toEqual([{
    blur: 4,
    x: 2,
    y: 3,
    spread: 6,
    isInset: false,
    color: "rgba(from #673241 calc(75 * 1%))"
  }]);
  createdBoxShadow = createBoxShadow(parsedBoxShadow);
  expect(createdBoxShadow).toBe("2px 3px 4px 6px rgba(from #673241 calc(75 * 1%))");

  boxShadow = "inset 2px 3px 4px 6px rgb(103, 50, 65)";
  parsedBoxShadow = parseBoxShadow(boxShadow);
  expect(parsedBoxShadow).toEqual([{
    blur: 4,
    x: 2,
    y: 3,
    spread: 6,
    isInset: true,
    color: "rgb(103, 50, 65)"
  }]);
  createdBoxShadow = createBoxShadow(parsedBoxShadow);
  expect(createdBoxShadow).toBe("inset 2px 3px 4px 6px rgb(103, 50, 65)");

  boxShadow = "var(--sjs2-border-offset-x-surface-default) var(--sjs2-border-offset-y-surface-default) var(--sjs2-border-blur-surface-default) var(--sjs2-border-spread-surface-default) var(--sjs2-color-utility-shadow-surface-default)";
  parsedBoxShadow = parseBoxShadow(boxShadow);
  expect(parsedBoxShadow[0]["color"]).toBe("var(--sjs2-color-utility-shadow-surface-default)");

  boxShadow = "inset 2px 3px 4px 6px rgb(103, 50, 65),1px 1px 1px 1px rgb(22, 21, 23),3px 3px 3px 3px rgb(32, 31, 33)";
  parsedBoxShadow = parseBoxShadow(boxShadow);
  expect(parsedBoxShadow).toEqual([{
    blur: 4,
    x: 2,
    y: 3,
    spread: 6,
    isInset: true,
    color: "rgb(103, 50, 65)"
  },
  {
    blur: 1,
    x: 1,
    y: 1,
    spread: 1,
    isInset: false,
    color: "rgb(22, 21, 23)"
  },
  {
    blur: 3,
    x: 3,
    y: 3,
    spread: 3,
    isInset: false,
    color: "rgb(32, 31, 33)"
  }]);
  createdBoxShadow = createBoxShadow(parsedBoxShadow);
  expect(createdBoxShadow).toBe("inset 2px 3px 4px 6px rgb(103, 50, 65),1px 1px 1px 1px rgb(22, 21, 23),3px 3px 3px 3px rgb(32, 31, 33)");

  createdBoxShadow = createBoxShadow([{} as any]);
  expect(createdBoxShadow).toBeFalsy();
});

describe("mergeValues and prototype keys", () => {
  afterEach(() => {
    delete (Object.prototype as any).polluted;
  });
  test("A __proto__ key is not merged, Bug#11856", () => {
    const dest: any = {};
    mergeValues(JSON.parse("{ \"a\": 1, \"__proto__\": { \"polluted\": \"yes\" } }"), dest);
    expect(({} as any).polluted, "Object.prototype is untouched").toBeUndefined();
    expect(Object.getPrototypeOf(dest), "the destination prototype is untouched").toBe(Object.prototype);
    expect(Object.keys(dest), "only the real key is merged").toEqual(["a"]);
    expect(dest.a).toBe(1);
  });
  test("A nested __proto__ key is not merged, Bug#11856", () => {
    const dest: any = { a: { b: 1 } };
    mergeValues(JSON.parse("{ \"a\": { \"c\": 2, \"__proto__\": { \"polluted\": \"yes\" } }, \"d\": { \"__proto__\": { \"polluted\": \"yes\" } } }"), dest);
    expect(({} as any).polluted, "Object.prototype is untouched").toBeUndefined();
    expect(dest).toEqual({ a: { b: 1, c: 2 }, d: {} });
    expect(Object.getPrototypeOf(dest.a)).toBe(Object.prototype);
    expect(Object.getPrototypeOf(dest.d)).toBe(Object.prototype);
  });
  test("mergeObjects skips __proto__ in every source, Bug#11856", () => {
    const res: any = mergeObjects({}, JSON.parse("{ \"__proto__\": { \"polluted\": \"yes\" } }"), JSON.parse("{ \"a\": { \"__proto__\": { \"polluted\": \"yes\" } } }"));
    expect(({} as any).polluted, "Object.prototype is untouched").toBeUndefined();
    expect(res).toEqual({ a: {} });
  });
  test("constructor and prototype keys are merged as own keys and never reach a shared prototype, Bug#11856", () => {
    const dest: any = {};
    mergeValues(JSON.parse("{ \"constructor\": { \"prototype\": { \"polluted\": \"yes\" } }, \"prototype\": { \"polluted\": \"yes\" } }"), dest);
    expect(({} as any).polluted, "Object.prototype is untouched").toBeUndefined();
    expect((Object as any).prototype.polluted, "Object.prototype through Object is untouched").toBeUndefined();
    expect(Object.prototype.hasOwnProperty.call(dest, "constructor"), "constructor is an own key").toBe(true);
    expect(dest.constructor).toEqual({ prototype: { polluted: "yes" } });
    expect(dest.prototype).toEqual({ polluted: "yes" });
    expect(Object.getPrototypeOf(dest)).toBe(Object.prototype);
  });
  test("Primitive values under Object.prototype member names are merged as own keys, Bug#11858", () => {
    const dest: any = {};
    mergeValues({ constructor: 1, toString: "a", valueOf: [1, 2] }, dest);
    expect(Object.keys(dest)).toEqual(["constructor", "toString", "valueOf"]);
    expect(dest.constructor).toBe(1);
    expect(dest.toString).toBe("a");
    expect(dest.valueOf).toEqual([1, 2]);
  });
  test("Only own keys of the source are merged; nested objects deep-merge and arrays are assigned by reference", () => {
    const src: any = Object.create({ inherited: 1 });
    const arr = [1, 2];
    src.own = { b: 2 };
    src.arr = arr;
    const dest: any = { own: { a: 1 } };
    mergeValues(src, dest);
    expect(dest.inherited, "inherited key is not merged").toBeUndefined();
    expect(dest.own).toEqual({ a: 1, b: 2 });
    expect(dest.arr).toBe(arr);
  });
  test("isProtoKey", () => {
    expect(isProtoKey("__proto__")).toBe(true);
    expect(isProtoKey("__PROTO__")).toBe(false);
    expect(isProtoKey("constructor")).toBe(false);
    expect(isProtoKey("prototype")).toBe(false);
    expect(isProtoKey("toString")).toBe(false);
    expect(isProtoKey("")).toBe(false);
  });
});

describe("the value at a data path of a plain object", () => {
  test("getValueByPath reads through the objects on the way", () => {
    const obj = { address: { geo: { lat: 1 }, list: [{ a: 1 }] }, q1: "v" };
    expect(getValueByPath(obj, ["address", "geo", "lat"]), "#1").toBe(1);
    expect(getValueByPath(obj, ["address", "geo"]), "#2").toBe(obj.address.geo);
    expect(getValueByPath(obj, ["q1"]), "#3").toBe("v");
    expect(getValueByPath(obj, []), "#4: an empty path").toBe(obj);
    expect(getValueByPath(obj, ["address", "zip", "x"]), "#5: a missing key on the way").toBeUndefined();
    expect(getValueByPath(obj, ["q1", "length"]), "#6: a string on the way").toBeUndefined();
    expect(getValueByPath(obj, ["address", "list", "0"]), "#7: an array on the way").toBeUndefined();
    expect(getValueByPath(undefined, ["a"]), "#8").toBeUndefined();
  });
  test("setValueByPath writes into copies of the objects on the way, unless they are the caller's own", () => {
    const stored = { geo: { lat: 1 } };
    const obj: any = { address: stored };
    setValueByPath(obj, ["address", "geo", "lng"], 2);
    expect(obj, "#1").toEqual({ address: { geo: { lat: 1, lng: 2 } } });
    expect(stored, "#2: the stored objects are not changed").toEqual({ geo: { lat: 1 } });
    setValueByPath(obj, ["address", "list", "x"], 3);
    expect(obj.address.list, "#3: a missing object is created").toEqual({ x: 3 });
    const own: any = { address: { street: "a" } };
    const inner = own.address;
    setValueByPath(own, ["address", "zip"], "z", true);
    expect(own.address, "#4: isOwnObj writes in place").toBe(inner);
    expect(inner, "#5").toEqual({ street: "a", zip: "z" });
  });
});

describe("isPlainObject and copyPlainValue", () => {
  test("isPlainObject is true for an object literal and a null-prototype object only", () => {
    class Custom { public a = 1; }
    expect(isPlainObject({}), "an object literal").toBe(true);
    expect(isPlainObject({ a: { b: 1 } }), "a nested object literal").toBe(true);
    expect(isPlainObject(Object.create(null)), "a null-prototype object").toBe(true);
    expect(isPlainObject([]), "an array").toBe(false);
    expect(isPlainObject(new Date()), "a Date").toBe(false);
    expect(isPlainObject(new Custom()), "a class instance").toBe(false);
    expect(isPlainObject(null), "null").toBe(false);
    expect(isPlainObject(undefined), "undefined").toBe(false);
    expect(isPlainObject("a"), "a string").toBe(false);
    expect(isPlainObject(1), "a number").toBe(false);
  });
  test("copyPlainValue copies plain objects and arrays and keeps any other value by reference", () => {
    class Custom { public a = 1; }
    const date = new Date(2020, 1, 1);
    const custom = new Custom();
    const fn = (): number => 1;
    const nullProto = Object.create(null);
    nullProto.x = { y: 1 };
    const src = { a: { b: [1, { c: 2 }] }, date: date, custom: custom, fn: fn, nullProto: nullProto, s: "s" };
    const res = copyPlainValue(src);
    expect(res, "the same content").toStrictEqual({ a: { b: [1, { c: 2 }] }, date: date, custom: custom, fn: fn, nullProto: { x: { y: 1 } }, s: "s" });
    expect(res !== src, "the root is copied").toBe(true);
    expect(res.a !== src.a, "a nested object is copied").toBe(true);
    expect(res.a.b !== src.a.b, "a nested array is copied").toBe(true);
    expect(res.a.b[1] !== src.a.b[1], "an object in an array is copied").toBe(true);
    expect(res.nullProto !== nullProto, "a null-prototype object is copied").toBe(true);
    expect(res.nullProto.x !== nullProto.x, "an object inside a null-prototype object is copied").toBe(true);
    expect(res.date, "a Date is kept by reference").toBe(date);
    expect(res.custom, "a class instance is kept by reference").toBe(custom);
    expect(res.fn, "a function is kept by reference").toBe(fn);
    const arr = [{ a: 1 }, date];
    const resArr = copyPlainValue(arr);
    expect(resArr !== arr && resArr[0] !== arr[0], "a root array and its objects are copied").toBe(true);
    expect(resArr[1], "a Date in a root array is kept").toBe(date);
    expect(copyPlainValue(5), "a number").toBe(5);
    expect(copyPlainValue(null), "null").toBe(null);
    expect(copyPlainValue(undefined), "undefined").toBeUndefined();
  });
  test("copyPlainValue skips a __proto__ key and keeps the copy's prototype", () => {
    const src = JSON.parse("{ \"__proto__\": { \"polluted\": 1 }, \"a\": { \"__proto__\": { \"b\": 2 }, \"c\": 3 } }");
    const res = copyPlainValue(src);
    expect(Object.keys(res), "the root keys").toStrictEqual(["a"]);
    expect(Object.getPrototypeOf(res), "the root prototype").toBe(Object.prototype);
    expect(res.polluted, "nothing comes from the skipped key").toBeUndefined();
    expect(Object.keys(res.a), "the nested keys").toStrictEqual(["c"]);
    expect(Object.getPrototypeOf(res.a), "the nested prototype").toBe(Object.prototype);
    expect(({} as any).polluted, "Object.prototype is untouched").toBeUndefined();
  });
});
