"use client";

import { type RefObject, useEffect } from "react";

export type ScrollEdgesOptions = {
  /** A stop for the keyboard while the box has something to scroll, and none while it fits. */
  focusable?: boolean;
};

/**
 * Says on a box that scrolls which of its ends has more to show: `data-overflow` holds `start`,
 * `end`, both, or is absent. The stylesheet fades those edges (scroll-fade.css) once the box
 * also carries `data-scroll-fade="x"` or `"y"`. The state is written straight onto the element,
 * so scrolling never renders.
 *
 * Use it where the scrolling box is another part's element and cannot be a `ScrollFade` (a list
 * of tabs, the popup of a menu). `axis` is the direction the box scrolls in. For a box that
 * mounts later than the component (a popup), pass something that changes when it does as
 * `mounted`, so the edges are watched from then on.
 *
 * With `{ focusable: true }` the box is a stop for the keyboard exactly while it has something
 * to scroll (`tabindex="0"`, written like `data-overflow`), so the arrow keys can scroll a box
 * that holds nothing focusable, and one whose content fits is passed over. A box that stops
 * scrolling while it holds the focus keeps it, and leaves the order once the focus has moved on.
 * Give that box no `tabIndex` of its own.
 */
export function useScrollEdges(
  ref: RefObject<HTMLElement | null>,
  axis: "x" | "y" = "x",
  mounted?: unknown,
  { focusable = false }: ScrollEdgesOptions = {},
) {
  useEffect(() => {
    const scroller = ref.current;
    if (!scroller) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      // Read from the right, a box counts its way back in negative numbers: its start is still
      // where nothing has been scrolled past.
      const start = Math.abs(axis === "x" ? scroller.scrollLeft : scroller.scrollTop);
      const visible = axis === "x" ? scroller.clientWidth : scroller.clientHeight;
      const total = axis === "x" ? scroller.scrollWidth : scroller.scrollHeight;
      const overflow = [start > 1 ? "start" : "", start + visible < total - 1 ? "end" : ""]
        .filter(Boolean)
        .join(" ");
      if (overflow) scroller.dataset.overflow = overflow;
      else delete scroller.dataset.overflow;
      if (!focusable) return;
      if (overflow) scroller.tabIndex = 0;
      // Taken out of the order while it holds the focus, the box would drop it to the page.
      else if (scroller.ownerDocument.activeElement !== scroller) {
        scroller.removeAttribute("tabindex");
      }
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    scroller.addEventListener("scroll", schedule, { passive: true });
    // A box that stopped scrolling while it held the focus leaves the order when the focus does.
    if (focusable) scroller.addEventListener("blur", schedule);
    // The box, and what it holds: the overflow changes when either changes its size.
    const observer = new ResizeObserver(schedule);
    observer.observe(scroller);
    // Also what joins later (rows that load, a form that opens): observing a child twice does
    // nothing, so every change of the list watches them all again.
    const watch = () => {
      for (const child of scroller.children) observer.observe(child);
      schedule();
    };
    watch();
    const joined = new MutationObserver(watch);
    joined.observe(scroller, { childList: true });
    return () => {
      cancelAnimationFrame(frame);
      scroller.removeEventListener("scroll", schedule);
      scroller.removeEventListener("blur", schedule);
      observer.disconnect();
      joined.disconnect();
      if (focusable) scroller.removeAttribute("tabindex");
    };
  }, [ref, axis, mounted, focusable]);
}
