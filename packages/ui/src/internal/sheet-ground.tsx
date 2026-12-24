"use client";

import { useCallback, useRef } from "react";

import { useGround, useGroundMode } from "@/components/ground/ground";
import { useScrollEdges } from "@/components/scroll-fade/use-scroll-edges";
import { sheetGround } from "@/internal/popup";

/** How high `box` may be, in px. */
function capOf(box: Element): number {
  const { maxHeight } = getComputedStyle(box);
  return maxHeight.endsWith("px") ? parseFloat(maxHeight) : Infinity;
}

/**
 * Whether a sheet goes on past its end. Only one that is as high as it may be does, by its room (its
 * positioner's height) or by a `max-h` of its own: what reaches over the edge of any other, an arrow or a
 * badge, stands there on purpose. One that scrolls whatever it holds, as a list does, is asked nothing
 * else. It is looked at as it would open now, without what an earlier size has left on it, so that a
 * sheet whose window was low for a moment is the same afterwards. `data-capped` tells its parts not to
 * give way, in a column only: in a row they would give up their width.
 */
function goesOn(sheet: HTMLElement): boolean {
  const positioner = sheet.parentElement;
  // A sheet that has just gone from the page is watched for a moment longer.
  if (!positioner) return false;
  const { scrollTop } = sheet;
  const { overflow } = sheet.dataset;
  delete sheet.dataset.overflow;
  delete sheet.dataset.capped;
  const { overflowY, flexDirection } = getComputedStyle(sheet);
  const cap = Math.min(capOf(sheet), capOf(positioner));
  const capped = sheet.offsetHeight >= cap - 1;
  if (capped && flexDirection === "column") sheet.dataset.capped = "";
  const scrolls = overflowY === "auto" || overflowY === "scroll";
  const on = (capped || scrolls) && sheet.scrollHeight - sheet.clientHeight > 1;
  if (on && overflow) sheet.dataset.overflow = overflow;
  if (sheet.scrollTop !== scrollTop) sheet.scrollTop = scrollTop;
  return on;
}

/**
 * What a sheet stands on while it goes on past its room: its ground, its edge, its shadow and its focus
 * ring. The sheet itself fades there as a `ScrollFade` does, and that mask cuts all four off it.
 *
 * It goes into the `Positioner`, after the popup, and is unseen while the sheet fits. The popup keeps its
 * element, its classes and its children, so a caller's own layout holds, and the focus on a sheet
 * without a control in it still scrolls with the arrow keys. It carries `sheetFades` and
 * `sheetScrolls`, and the positioner `sheetRoom`. The edges are watched from here because this is
 * mounted exactly as long as the popup is, while it fades out too.
 */
export function SheetGround() {
  const sheet = useRef<HTMLElement | null>(null);
  const ground = useGround();
  const groundMode = useGroundMode();
  const own = useCallback((element: HTMLDivElement | null) => {
    sheet.current = element?.parentElement?.querySelector(":scope > [data-scroll-fade]") ?? null;
  }, []);
  useScrollEdges(sheet, "y", undefined, { goesOn });
  return (
    <div
      ref={own}
      aria-hidden
      data-slot="sheet-ground"
      data-theme={ground}
      data-mode={groundMode}
      className={sheetGround}
    />
  );
}
