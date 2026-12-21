"use client";

import { createContext, type RefObject, useContext, useId, useLayoutEffect, useState } from "react";

import type { DockPosition } from "./dock";

/**
 * Where a docked part stands when it is given no `position`: `fixed` on a page, `column` inside
 * a `DatabaseView`, which provides it, so its search dock, its bar of what is chosen and a
 * `DockStack` around both stand at the window's foot across the view. Internal.
 */
export const DockPositionContext = createContext<DockPosition>("fixed");

/** Where a docked part stands: the place it is given, else the one of the box around it. */
export function useDockPosition(given: DockPosition | undefined): DockPosition {
  const around = useContext(DockPositionContext);
  return given ?? around;
}

/** The computed values that make a box the containing block of the fixed boxes inside it. */
export type FrameStyle = Pick<
  CSSStyleDeclaration,
  | "transform"
  | "translate"
  | "scale"
  | "rotate"
  | "perspective"
  | "filter"
  | "backdropFilter"
  | "contain"
  | "containerType"
  | "willChange"
>;

/**
 * Whether a box with this computed style holds the fixed boxes inside it: they are then placed
 * in it rather than in the window (a dialog's sheet placed by `translate` or `scale`, a box with
 * a `filter`, a `contain`ed or `container-type` box, one that says it will change those).
 */
export function holdsFixed(style: FrameStyle): boolean {
  const set = (value: string) => value !== "" && value !== "none";
  return (
    set(style.transform) ||
    set(style.translate) ||
    set(style.scale) ||
    set(style.rotate) ||
    set(style.perspective) ||
    set(style.filter) ||
    set(style.backdropFilter) ||
    /\b(?:layout|paint|strict|content)\b/.test(style.contain) ||
    (style.containerType !== "" && style.containerType !== "normal") ||
    /\b(?:transform|translate|scale|rotate|perspective|filter)\b/.test(style.willChange)
  );
}

/**
 * The anchor names a part in the `column` place is placed by: its room (as wide as the box it
 * stands in), the pane beside the content there, and the box that scrolls in the frame holding
 * it (`foot`, none in the window).
 */
export type ColumnAnchors = { room: string; pane: string; foot: string | null };

/**
 * The insets of a part in the `column` place, written in anchors so the browser lays it out with
 * the box it stands in, in the same frame: from the room's left edge to its right edge or the
 * pane's left edge, whichever is further left (the pane need not be there), and at the foot of
 * the window, or of the box that scrolls in a dialog's sheet.
 */
export function columnInsets(anchors: ColumnAnchors): Record<string, string> {
  return {
    left: `anchor(${anchors.room} left)`,
    right: `max(anchor(${anchors.room} right), anchor(${anchors.pane} left, 0px))`,
    ...(anchors.foot === null ? {} : { bottom: `anchor(${anchors.foot} bottom)` }),
  };
}

/**
 * The nearest layer of its own around `element`, if any: a box that is fixed itself (a dialog's
 * viewport, a sheet) or holds the fixed boxes inside it (`holdsFixed`). Inside one, the window's
 * foot is not the part's: a dialog's sheet is not placed by a transform under reduced motion,
 * yet it still stands over the page.
 */
function frameAround(element: HTMLElement): HTMLElement | null {
  for (let up = element.parentElement; up && up !== document.body; up = up.parentElement) {
    const style = getComputedStyle(up);
    if (style.position === "fixed" || holdsFixed(style)) return up;
  }
  return null;
}

/** The nearest box from `box` up that scrolls, short of `frame`. */
function scrollerWithin(box: HTMLElement, frame: HTMLElement): HTMLElement | null {
  for (let up: HTMLElement | null = box; up && up !== frame; up = up.parentElement) {
    const overflow = getComputedStyle(up).overflowY;
    if (overflow === "auto" || overflow === "scroll") return up;
  }
  return null;
}

/**
 * The pane of the first `DetailPaneLayout` in `box`, where it stands beside the content (as a
 * sheet on a narrow window it is not in the page, and leaves the content its width).
 */
function paneIn(box: HTMLElement): HTMLElement | null {
  const layout = box.querySelector('[data-slot="detail-pane-layout"]');
  return layout?.querySelector<HTMLElement>(':scope > [data-slot="detail-pane"]') ?? null;
}

/** Sets an anchor name on an element the part does not own, and says how to take it back. */
function lend(element: HTMLElement, name: string): () => void {
  const before = element.style.getPropertyValue("anchor-name");
  element.style.setProperty("anchor-name", name);
  return () => {
    if (before) element.style.setProperty("anchor-name", before);
    else element.style.removeProperty("anchor-name");
  };
}

/**
 * Places a part in the `column` place (`dockPlaces.column`): at the foot of the window, in the
 * middle of the box it stands in and as wide, clear of a pane beside the content there. Nothing
 * the box holds can move it: a list searched down to nothing or a filter that hides what is
 * chosen leave it where it is (#430).
 *
 * - It is placed by CSS anchors on its room and the pane (`columnInsets`), so the browser lays it
 *   out with the box in every frame: it follows a sidebar's glide, a pane's column and a page
 *   that centres the box, with no frame behind. Where anchors are not known it stands in the
 *   middle of the window, as `fixed` does.
 * - In a layer of its own (`frameAround`: a dialog, a sheet, a box that holds fixed boxes), it
 *   stands at the foot of the box that scrolls there, the dialog's body, placed in the layer's
 *   box (`absolute`) by the same anchors; with none, it stands
 *   `sticky` at the end of its box (`data-dock-flow`), as it did in the flow, since the window's
 *   foot is not its own. A box that fades at its edges does not fade its foot while a docked
 *   part shows there (scroll-fade.css).
 * - It keeps its height as room at the end of the box (`room`, after the part), as a part in the
 *   flow did: the last records can be scrolled clear of the docks. A docked part keeps its height
 *   while it comes and goes (unseen, not gone), so the room is measured once and again when the
 *   window is resized.
 * - It says whether the box is out of the window (`away`): the part then leaves
 *   (`data-dock-away`, dock.css), unless the keyboard is in it or the search in it is open.
 */
export function useDockColumn(
  place: RefObject<HTMLElement | null>,
  room: RefObject<HTMLElement | null>,
  enabled: boolean,
): boolean {
  const [away, setAway] = useState(false);
  const id = useId().replace(/[^\w-]/g, "");
  useLayoutEffect(() => {
    const placed = place.current;
    const spacer = room.current;
    const box = spacer?.parentElement;
    if (!enabled || !placed || !spacer || !box) return;

    const undo: (() => void)[] = [];
    const frame = frameAround(placed);
    const scroller = frame ? scrollerWithin(box, frame) : null;
    const anchored = typeof CSS !== "undefined" && CSS.supports("anchor-name: --dock");
    let watch: MutationObserver | null = null;

    // In a layer it is placed in the layer's own box (`absolute`), not in the window: a fixed
    // box may not take its edges from what stands in another fixed box (a dialog's viewport).
    // That box has to stand outside what scrolls, or the part would scroll with the list.
    let flow = frame !== null && (scroller === null || !anchored);
    if (frame && !flow) {
      placed.style.setProperty("position", "absolute");
      const holder = placed.offsetParent;
      if (holder === null || holder === document.body || scroller?.contains(holder)) {
        placed.style.removeProperty("position");
        flow = true;
      } else {
        undo.push(() => placed.style.removeProperty("position"));
      }
    }

    if (flow) {
      placed.setAttribute("data-dock-flow", "");
      spacer.style.setProperty("display", "none");
      undo.push(() => {
        placed.removeAttribute("data-dock-flow");
        spacer.style.removeProperty("display");
      });
    } else if (anchored) {
      const anchors: ColumnAnchors = {
        room: `--dock-room-${id}`,
        pane: `--dock-pane-${id}`,
        foot: scroller ? `--dock-foot-${id}` : null,
      };
      undo.push(lend(spacer, anchors.room));
      if (scroller && anchors.foot) undo.push(lend(scroller, anchors.foot));
      const insets = columnInsets(anchors);
      for (const [property, value] of Object.entries(insets)) {
        placed.style.setProperty(property, value);
      }
      undo.push(() => {
        for (const property of Object.keys(insets)) placed.style.removeProperty(property);
      });
      // The pane, named where it stands, and again when it is drawn anew (a sheet on a narrow
      // window that becomes a pane again, a layout that comes later).
      let pane: HTMLElement | null = null;
      let unlend: (() => void) | null = null;
      const findPane = () => {
        const next = paneIn(box);
        if (next === pane) return;
        unlend?.();
        pane = next;
        unlend = pane ? lend(pane, anchors.pane) : null;
      };
      findPane();
      watch = new MutationObserver(findPane);
      watch.observe(box, { childList: true, subtree: true });
      undo.push(() => unlend?.());
    }

    const roomFor = () => {
      if (!flow) spacer.style.setProperty("height", `${placed.offsetHeight}px`);
    };
    roomFor();
    undo.push(() => spacer.style.removeProperty("height"));
    window.addEventListener("resize", roomFor);

    const sight = new IntersectionObserver(([entry]) => {
      if (entry) setAway(!entry.isIntersecting);
    });
    sight.observe(box);

    return () => {
      watch?.disconnect();
      sight.disconnect();
      window.removeEventListener("resize", roomFor);
      for (const step of undo.reverse()) step();
      setAway(false);
    };
  }, [place, room, enabled, id]);
  return away;
}
