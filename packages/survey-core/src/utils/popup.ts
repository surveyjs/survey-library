export type VerticalPosition = "top" | "bottom" | "middle";
export type HorizontalPosition = "left" | "right" | "center";
export type PositionMode = "flex" | "fixed";
// The sides of the target a popup can open on, in the order it tries them (PopupModel.placements)
export type PopupPlacement = "bottom" | "top" | "right" | "left";
// How a popup that opens below or above its target lines up with it: the start, center or end edges
export type PopupPlacementAlign = "start" | "center" | "end";
export interface IPosition {
  left?: number | string;
  top?: number | string;
}

export interface INumberPosition extends IPosition {
  left?: number;
  top?: number;
}

export interface ISize {
  width: number;
  height: number;
}

export class Rect implements ISize, INumberPosition {
  constructor(private x: number, private y: number, public width: number, public height: number) { }
  public get left(): number {
    return this.x;
  }
  public get top(): number {
    return this.y;
  }
  public get right(): number {
    return this.x + this.width;
  }
  public get bottom(): number {
    return this.y + this.height;
  }
}

export class PopupUtils {
  public static bottomIndent = 16;

  public static calculatePosition(
    targetRect: Rect,
    height: number,
    width: number,
    verticalPosition: VerticalPosition,
    horizontalPosition: HorizontalPosition,
    positionMode: PositionMode = "flex"
  ): INumberPosition {
    let currentLeft = targetRect.left;
    let currentTop = targetRect.top;

    if (positionMode === "flex") {
      if (horizontalPosition == "center")
        currentLeft = (targetRect.left + targetRect.right - width) / 2;
      else if (horizontalPosition == "left") currentLeft = targetRect.left - width;
      else currentLeft = targetRect.right;
    }

    if (verticalPosition == "middle")
      currentTop = (targetRect.top + targetRect.bottom - height) / 2;
    else if (verticalPosition == "top") currentTop = targetRect.top - height;
    else currentTop = targetRect.bottom;

    if (horizontalPosition != "center" && verticalPosition != "middle") {
      if (verticalPosition == "top") {
        currentTop = currentTop + targetRect.height;
      } else {
        currentTop = currentTop - targetRect.height;
      }
    }

    return { left: Math.round(currentLeft), top: Math.round(currentTop) };
  }

  public static getCorrectedVerticalDimensions(
    top: number,
    height: number,
    windowHeight: number,
    verticalPosition: VerticalPosition,
    canShrink: boolean = true,
    margins: { top: number, bottom: number } = { top: 0, bottom: 0 }
  ) {
    let result;
    const maxHeight = windowHeight - PopupUtils.bottomIndent;
    if (verticalPosition === "top") {
      result = { height: height, top: top };
    }
    if (top < -margins.top) {
      result = { height: canShrink ? height + top : height, top: -margins.top };
    } else if (height + top > windowHeight) {
      let newHeight = Math.min(height, maxHeight - top);
      result = { height: canShrink ? newHeight : height, top: canShrink ? top : top - (height - newHeight) };
    }
    if (result) {
      result.height = Math.min(result.height, maxHeight);
      result.top = Math.max(result.top, -margins.top);
    }
    return result;
  }

  public static updateHorizontalDimensions(
    left: number,
    width: number,
    windowWidth: number,
    horizontalPosition: HorizontalPosition,
    positionMode: PositionMode = "flex",
    margins: { left: number, right: number } = { left: 0, right: 0 }
  ) {
    width += (margins.left + margins.right);
    let newWidth = undefined, newLeft = left;

    if (horizontalPosition === "center") {
      if (positionMode === "fixed") {
        if (left + width > windowWidth) {
          newWidth = windowWidth - left;
        }
        newLeft -= margins.left;
      } else {
        if (left < 0) {
          newLeft = margins.left;
          newWidth = Math.min(width, windowWidth);
        } else if (width + left > windowWidth) {
          newLeft = windowWidth - width;
          newLeft = Math.max(newLeft, margins.left);
          newWidth = Math.min(width, windowWidth);
        }
      }
    }

    if (horizontalPosition === "left") {
      if (left < 0) {
        newLeft = margins.left;
        newWidth = Math.min(width, windowWidth);
      }
    }
    if (horizontalPosition === "right") {
      if (width + left > windowWidth) {
        newWidth = windowWidth - left;
      }
    }

    return { width: newWidth - margins.left - margins.right, left: newLeft };
  }

  public static updateVerticalPosition(
    targetRect: Rect,
    height: number,
    horizontalPosition: HorizontalPosition,
    verticalPosition: VerticalPosition,
    windowHeight: number
  ): VerticalPosition {
    if (verticalPosition === "middle") return verticalPosition;

    let deltaTop = height - (targetRect.top + (horizontalPosition !== "center" ? targetRect.height : 0));
    let deltaBottom = height + targetRect.bottom - (horizontalPosition !== "center" ? targetRect.height : 0) - windowHeight;
    if (deltaTop > 0 && deltaBottom <= 0 && verticalPosition == "top") {
      verticalPosition = "bottom";
    } else if (deltaBottom > 0 && deltaTop <= 0 && verticalPosition == "bottom") {
      verticalPosition = "top";
    } else if (deltaBottom > 0 && deltaTop > 0) {
      verticalPosition = deltaTop < deltaBottom ? "top" : "bottom";
    }
    return verticalPosition;
  }

  public static updateHorizontalPosition(
    targetRect: Rect,
    width: number,
    horizontalPosition: HorizontalPosition,
    windowWidth: number
  ): HorizontalPosition {
    if (horizontalPosition === "center") return horizontalPosition;

    let deltaLeft = width - targetRect.left;
    let deltaRight = width + targetRect.right - windowWidth;
    if (deltaLeft > 0 && deltaRight <= 0 && horizontalPosition == "left") {
      horizontalPosition = "right";
    } else if (deltaRight > 0 && deltaLeft <= 0 && horizontalPosition == "right") {
      horizontalPosition = "left";
    } else if (deltaRight > 0 && deltaLeft > 0) {
      horizontalPosition = deltaLeft < deltaRight ? "left" : "right";
    }
    return horizontalPosition;
  }

  // Tries the placements in the given order and returns the first one where the popup fits the area in full.
  // When none fits, the popup keeps its size and moves inside the area as close below the target as it can,
  // covering the target ("over"). Only a popup taller than the area is shrunk to it, by the caller.
  // `edge` is the room kept between the popup and the area edges, `gap` is the room between the popup and the target.
  // `minHeight`: a popup that fits neither below nor above in full gets shorter, down to this height, before it opens
  // on a side. It opens below or above, where there is more room, and `height` is returned. By default the popup keeps its height.
  // Below or above the target, the popup lines up with it by `align` and stays inside the area horizontally.
  // On a side of the target, their middles line up, else their top edges, else their bottom edges. With no room for
  // any of these, the popup is as close to the middle of the target as the area lets it.
  public static calculatePlacementPosition(
    targetRect: Rect,
    width: number,
    height: number,
    areaWidth: number,
    areaHeight: number,
    placements: Array<PopupPlacement>,
    align: PopupPlacementAlign = "start",
    isRtl: boolean = false,
    edge: number = 0,
    gap: number = 0,
    minHeight: number = height
  ): { placement: PopupPlacement | "over", top: number, left: number, height?: number } {
    const minLeft = edge, maxLeft = areaWidth - edge - width;
    const minTop = edge, maxTop = areaHeight - edge - height;
    const getLeft = (): number => {
      const isStartLeft = !isRtl;
      let left = (targetRect.left + targetRect.right - width) / 2;
      if (align === "start") left = isStartLeft ? targetRect.left : targetRect.right - width;
      if (align === "end") left = isStartLeft ? targetRect.right - width : targetRect.left;
      return Math.max(minLeft, Math.min(left, maxLeft));
    };
    const getSideTop = (): number => {
      const middle = (targetRect.top + targetRect.bottom - height) / 2;
      const aligned = [middle, targetRect.top, targetRect.bottom - height].filter(top => top >= minTop && top <= maxTop);
      return aligned.length > 0 ? aligned[0] : Math.max(minTop, Math.min(middle, maxTop));
    };
    const fitsWidth = minLeft <= maxLeft, fitsHeight = minTop <= maxTop;
    const calculate = (placement: PopupPlacement): { placement: PopupPlacement, top: number, left: number, fits: boolean } => {
      if (placement === "bottom") {
        return { placement, top: targetRect.bottom + gap, left: getLeft(), fits: targetRect.bottom + gap <= maxTop && fitsWidth };
      }
      if (placement === "top") {
        return { placement, top: targetRect.top - gap - height, left: getLeft(), fits: targetRect.top - gap - height >= minTop && fitsWidth };
      }
      if (placement === "right") {
        return { placement, top: getSideTop(), left: targetRect.right + gap, fits: targetRect.right + gap <= maxLeft && fitsHeight };
      }
      return { placement, top: getSideTop(), left: targetRect.left - gap - width, fits: targetRect.left - gap - width >= minLeft && fitsHeight };
    };
    // In a right-to-left layout the sides are mirrored, as horizontalPosition is
    const physical = placements.map(p => isRtl && (p === "left" || p === "right") ? (p === "left" ? "right" : "left") : p);
    const results = physical.map(p => calculate(p));
    const result = results.filter(r => r.fits)[0];
    if (minHeight < height && fitsWidth && (!result || result.placement === "right" || result.placement === "left")) {
      const roomBelow = physical.indexOf("bottom") > -1 ? areaHeight - edge - targetRect.bottom - gap : 0;
      const roomAbove = physical.indexOf("top") > -1 ? targetRect.top - gap - edge : 0;
      const room = Math.floor(Math.max(roomBelow, roomAbove));
      if (room >= minHeight) {
        const isBelow = roomBelow >= roomAbove;
        return {
          placement: isBelow ? "bottom" : "top", height: room, left: Math.round(getLeft()),
          top: Math.round(isBelow ? targetRect.bottom + gap : targetRect.top - gap - room)
        };
      }
    }
    if (!result) {
      return { placement: "over", top: Math.round(Math.max(minTop, Math.min(targetRect.bottom + gap, maxTop))), left: Math.round(getLeft()) };
    }
    return { placement: result.placement, top: Math.round(result.top), left: Math.round(result.left) };
  }

  public static calculatePopupDirection(
    verticalPosition: VerticalPosition,
    horizontalPosition: HorizontalPosition
  ) {
    var popupDirection: string;
    if (horizontalPosition == "center" && verticalPosition != "middle") {
      popupDirection = verticalPosition;
    } else if (horizontalPosition != "center") {
      popupDirection = horizontalPosition;
    }
    return popupDirection;
  }

  //called when showPointer  is true
  public static calculatePointerTarget(
    targetRect: Rect,
    top: number,
    left: number,
    verticalPosition: VerticalPosition,
    horizontalPosition: HorizontalPosition,
    marginLeft: number = 0,
    marginRight: number = 0
  ) {
    var targetPos: INumberPosition = {};
    if (horizontalPosition != "center") {
      targetPos.top = targetRect.top + targetRect.height / 2;
      targetPos.left = targetRect[horizontalPosition];
    } else if (verticalPosition != "middle") {
      targetPos.top = targetRect[verticalPosition];
      targetPos.left = targetRect.left + targetRect.width / 2;
    }
    targetPos.left = Math.round(targetPos.left - left);
    targetPos.top = Math.round(targetPos.top - top);
    if (horizontalPosition == "left") {
      targetPos.left -= marginLeft + marginRight;
    }
    if (horizontalPosition === "center") {
      targetPos.left -= marginLeft;
    }
    return targetPos;
  }
}
