import { DomDocumentHelper, DomWindowHelper } from "../global_variables_utils";

export interface IVerticalDimensions {
  paddingTop: string;
  paddingBottom: string;
  marginTop: string;
  marginBottom: string;
  borderTopWidth: string;
  borderBottomWidth: string;
  heightFrom: string;
  heightTo: string;
}

export function getVerticalDimensions(el: HTMLElement): IVerticalDimensions {
  if (DomDocumentHelper.isAvailable()) {
    const { paddingTop, paddingBottom, borderTopWidth, borderBottomWidth, marginTop, marginBottom, boxSizing } = DomDocumentHelper.getComputedStyle(el);
    const { offsetHeight } = el;
    let heightTo = offsetHeight + "px";
    if (boxSizing == "content-box") {
      let heightPx = offsetHeight;
      [borderBottomWidth, borderTopWidth, paddingBottom, paddingTop].forEach((style) => {
        heightPx -= parseFloat(style);
      });
      heightTo = heightPx + "px";
    }
    return {
      paddingTop,
      paddingBottom,
      borderTopWidth,
      borderBottomWidth,
      marginTop,
      marginBottom,
      heightFrom: "0px",
      heightTo: heightTo
    };
  } else {
    return undefined;
  }
}

export function setPropertiesOnElementForAnimation(el: HTMLElement, styles: any, prefix: string = "--animation-"): void {
  (el as any)["__sv_created_properties"] = (el as any)["__sv_created_properties"] ?? [];
  Object.keys(styles).forEach((key) => {
    const propertyName = `${prefix}${key.split(/\.?(?=[A-Z])/).join("-").toLowerCase()}`;
    el.style.setProperty(propertyName, (styles as any)[key]);
    (el as any)["__sv_created_properties"].push(propertyName);
  });
}

export function prepareElementForVerticalAnimation(el: HTMLElement): void {
  setPropertiesOnElementForAnimation(el, getVerticalDimensions(el));
}

// Rows can render inside content that animates in (lazy rendering) and grow it past the height measured before the
// animation started. The keyframes hold that height until the animation ends, so the content would overflow it and
// then jump to its real height. While the content animates in, raise --animation-height-to on every frame, before the
// frame is painted. A ResizeObserver would change the layout inside its own callback, which WebKit reports as a
// "ResizeObserver loop" error. Returns the function that stops following.
export function followVerticalAnimationHeight(el: HTMLElement): () => void {
  if (!el || !DomWindowHelper.isAvailable()) return () => { };
  let frame: number;
  const update = () => {
    updateVerticalAnimationHeight(el);
    frame = DomWindowHelper.requestAnimationFrame(update);
  };
  frame = DomWindowHelper.requestAnimationFrame(update);
  return () => DomWindowHelper.cancelAnimationFrame(frame);
}

function updateVerticalAnimationHeight(el: HTMLElement): void {
  const style = el.style;
  const heightTo = parseFloat(style.getPropertyValue("--animation-height-to"));
  const computedStyle = DomDocumentHelper.getComputedStyle(el);
  if (isNaN(heightTo) || !computedStyle) return;
  // scrollHeight includes the padding the keyframes apply at this moment; replace it with the final one
  let height = el.scrollHeight - (parseFloat(computedStyle.paddingTop) || 0) - (parseFloat(computedStyle.paddingBottom) || 0);
  if (computedStyle.boxSizing != "content-box") {
    ["padding-top", "padding-bottom", "border-top-width", "border-bottom-width"].forEach((name) => {
      height += parseFloat(style.getPropertyValue("--animation-" + name)) || 0;
    });
  }
  if (height > heightTo + 0.5) {
    style.setProperty("--animation-height-to", height + "px");
  }
}

export function cleanHtmlElementAfterAnimation(el: HTMLElement): void {
  if (Array.isArray((el as any)["__sv_created_properties"])) {
    (el as any)["__sv_created_properties"].forEach((propertyName: string) => {
      el.style.removeProperty(propertyName);
    });
    delete (el as any)["__sv_created_properties"];
  }
}
