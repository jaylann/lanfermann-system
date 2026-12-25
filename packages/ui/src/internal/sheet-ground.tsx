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

const isAtCap = (box: HTMLElement) => box.offsetHeight >= capOf(box) - 1;

const scrollsItself = (box: Element) => /auto|scroll/.test(getComputedStyle(box).overflowY);

/** The least a list in a sheet is squeezed to, in px: two rows. */
const LEAST = 80;

/**
 * Whether `part`, a list in a sheet, was squeezed below what one can read. One that never gives way (a
 * text field with more in it than it shows) is as high as it was meant to be.
 */
const isSqueezed = (part: Element) =>
  getComputedStyle(part).flexShrink !== "0" &&
  scrollsItself(part) &&
  part.clientHeight < Math.min(LEAST, part.scrollHeight, capOf(part)) - 1;

/**
 * Whether a sheet goes on past its end. Only one that is as high as it may be does, by its room (its
 * positioner's height) or by a `max-h` of its own: what reaches over the edge of any other, an arrow or a
 * badge, stands there on purpose. One that scrolls whatever it holds needs no cap. A sheet whose own
 * list would be squeezed to less than two rows goes on as well, and the list gets its height back.
 *
 * It is looked at as it would open now, without what an earlier size has left on it, so that a sheet
 * whose window was low for a moment is the same afterwards. `data-capped` tells its parts not to give
 * way, in a column only: in a row they would give up their width. A part whose height has a transition
 * (a list with `transition-all`) is looked at again and again until it rests.
 */
function goesOn(sheet: HTMLElement): boolean {
  const positioner = sheet.parentElement;
  // A sheet that has just gone from the page is watched for a moment longer.
  if (!positioner) return false;
  const { scrollTop } = sheet;
  const { overflow } = sheet.dataset;
  delete sheet.dataset.overflow;
  delete sheet.dataset.capped;
  const capped = isAtCap(sheet) || isAtCap(positioner);
  if (capped && getComputedStyle(sheet).flexDirection === "column") sheet.dataset.capped = "";
  const on =
    (capped || scrollsItself(sheet)) &&
    (sheet.scrollHeight - sheet.clientHeight > 1 || [...sheet.children].some(isSqueezed));
  // So that its edges are read with every part at its height.
  if (on) sheet.dataset.overflow = overflow ?? "end";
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
 *
 * `list` is for a sheet that is one long list and always scrolls: there is nothing to decide, and laying
 * out a thousand rows twice more would be felt.
 */
export function SheetGround({ list = false }: { list?: boolean }) {
  const sheet = useRef<HTMLElement | null>(null);
  const ground = useGround();
  const groundMode = useGroundMode();
  const own = useCallback((element: HTMLDivElement | null) => {
    sheet.current = element?.parentElement?.querySelector(":scope > [data-scroll-fade]") ?? null;
    if (!element || !sheet.current) return;
    // As far inside the positioner as the sheet, which may have a margin.
    const { marginTop, marginRight, marginBottom, marginLeft } = getComputedStyle(sheet.current);
    element.style.inset = [marginTop, marginRight, marginBottom, marginLeft].join(" ");
  }, []);
  useScrollEdges(sheet, "y", undefined, { goesOn: list ? undefined : goesOn });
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
