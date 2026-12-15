"use client";

import { type RefObject, useEffect } from "react";

export type ScrollEdgesOptions = {
  /** A stop for the keyboard while the box has something to scroll, and none while it fits. */
  focusable?: boolean;
};

/** How long a box still counts as scrolling after its last scroll event, in ms. */
export const SCROLLING_HOLD = 600;

/**
 * Says on `element` that it scrolls: `data-scrolling` from the first `mark` until `hold` ms have
 * passed without another. Call `mark` on every scroll event and `stop` when the box is let go.
 * Each mark starts the one timer again; the attribute is written only when it comes and goes,
 * so a run of scroll events touches the element's style once.
 */
export function scrollingFlag(
  element: { dataset: DOMStringMap },
  hold: number = SCROLLING_HOLD,
): { mark: () => void; stop: () => void } {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const settle = () => {
    timer = undefined;
    delete element.dataset.scrolling;
  };
  return {
    mark() {
      if (timer === undefined) element.dataset.scrolling = "";
      else clearTimeout(timer);
      timer = setTimeout(settle, hold);
    },
    stop() {
      if (timer === undefined) return;
      clearTimeout(timer);
      settle();
    },
  };
}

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
 *
 * While the box scrolls, and until 600ms after its last scroll, it carries `data-scrolling`, so
 * a quiet scroll bar can show itself (`data-scroll-bar="quiet"`, scroll-fade.css).
 *
 * What the box shows when it first appears stands at once: an edge that is there on page load
 * does not fade in. Two frames later it is `data-scroll-live`, and from then on an edge that
 * comes or goes with scrolling, or with content that joins, fades.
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
    const scrolling = scrollingFlag(scroller);
    const scrolled = () => {
      scrolling.mark();
      schedule();
    };
    update();
    // The first state stands at once: the fade transitions only on a box that is
    // `data-scroll-live` (scroll-fade.css), which it becomes once that state has been drawn.
    // One frame is not enough, as the change and the attribute would land in one style change
    // and the edge would still fade in; the second frame comes after the first was styled.
    let live = requestAnimationFrame(() => {
      live = requestAnimationFrame(() => scroller.setAttribute("data-scroll-live", ""));
    });
    scroller.addEventListener("scroll", scrolled, { passive: true });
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
      cancelAnimationFrame(live);
      scroller.removeAttribute("data-scroll-live");
      scrolling.stop();
      scroller.removeEventListener("scroll", scrolled);
      scroller.removeEventListener("blur", schedule);
      observer.disconnect();
      joined.disconnect();
      if (focusable) scroller.removeAttribute("tabindex");
    };
  }, [ref, axis, mounted, focusable]);
}
