"use client";

import { type RefObject, useEffect } from "react";

import { keepFocusClear } from "./clear-of-fade";

export type ScrollEdgesOptions = {
  /** A stop for the keyboard while the box has something to scroll, and none while it fits. */
  focusable?: boolean;
  /**
   * For a box that scrolls only while it has to (a sheet): whether it goes on at all, since a part that
   * reaches over its edge on purpose looks the same to the browser. Asked when a size in the box
   * changes and when it has come in, but never while it scrolls: looking at it may stop the scroll, so
   * it is asked once that has come to rest. A function that stays the same.
   */
  goesOn?: (box: HTMLElement) => boolean;
};

/** How long a box still counts as scrolling after its last scroll event, in ms. */
export const SCROLLING_HOLD = 600;

/**
 * Says on `element` that it scrolls: `data-scrolling` from the first `mark` until `hold` ms have
 * passed without another. Call `mark` on every scroll event and `stop` when the box is let go.
 * Each mark starts the one timer again; the attribute is written only when it comes and goes,
 * so a run of scroll events touches the element's style once. `rested` is called once it has come to rest,
 * not where the box is let go.
 */
export function scrollingFlag(
  element: { dataset: DOMStringMap },
  hold: number = SCROLLING_HOLD,
  rested?: () => void,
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
      timer = setTimeout(() => {
        settle();
        rested?.();
      }, hold);
    },
    stop() {
      if (timer === undefined) return;
      clearTimeout(timer);
      settle();
    },
  };
}

/** How far a touch target can reach past its control, in px: half of its 44px (touch.css). */
const TARGET_REACH = 22;

/** How long sizes have to stand before a box is measured without targets, in ms. */
const SIZES_REST = 100;

/** What the box shows of its content along `axis`, and all there is, in px. */
function extentOf(box: HTMLElement, axis: "x" | "y") {
  return axis === "x"
    ? { visible: box.clientWidth, total: box.scrollWidth }
    : { visible: box.clientHeight, total: box.scrollHeight };
}

/** Whether the controls in the box carry touch targets: for a finger, or where one is forced. */
const drawsTargets = (box: HTMLElement) =>
  window.matchMedia("(pointer: coarse)").matches || box.closest('[data-pointer="coarse"]') !== null;

/**
 * Whether the content fits once the touch targets are left out: the invisible one under the last
 * key reaches past the box's end, and the browser counts it as more to scroll to. Measured, so an
 * overflow of the content's own, however small, is never taken for one. It lays the box out
 * twice more, which is dear where it holds many targets.
 */
function fitsWithoutTargets(box: HTMLElement, axis: "x" | "y"): boolean {
  const { scrollLeft, scrollTop } = box;
  box.style.setProperty("--touch-target-size", "0px");
  const { visible, total } = extentOf(box, axis);
  box.style.removeProperty("--touch-target-size");
  // A box at its very end was moved back while it had less to scroll.
  if (box.scrollLeft !== scrollLeft) box.scrollLeft = scrollLeft;
  if (box.scrollTop !== scrollTop) box.scrollTop = scrollTop;
  return total - visible <= 1;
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
 * A box whose content fits says and fades nothing on a touch screen either, where the invisible
 * target of its last key reaches past its end. Only the edges are decided so: the box still
 * scrolls by those few pixels, and a script finds it as the browser lays it out.
 *
 * While the box scrolls, and until 600ms after its last scroll, it carries `data-scrolling`, so
 * a quiet scroll bar can show itself (`data-scroll-bar="quiet"`, scroll-fade.css).
 *
 * A control the keyboard reaches in a box that scrolls sideways is scrolled clear of its fade
 * (`clear-of-fade.ts`); one that is pressed stays under the pointer.
 *
 * What the box shows when it first appears stands at once: an edge that is there on page load
 * does not fade in. Two frames later it is `data-scroll-live`, and from then on an edge that
 * comes or goes with scrolling, or with content that joins, fades.
 */
export function useScrollEdges(
  ref: RefObject<HTMLElement | null>,
  axis: "x" | "y" = "x",
  mounted?: unknown,
  { focusable = false, goesOn }: ScrollEdgesOptions = {},
) {
  useEffect(() => {
    const scroller = ref.current;
    if (!scroller) return;
    let frame = 0;
    // Whether the content fits, and the extent it was found at.
    let verdict: { fits: boolean; visible: number; total: number } | undefined;
    let resting: ReturnType<typeof setTimeout> | undefined;
    // Set by the observers: a size changed, whether or not the extent did.
    let sized = false;
    // Whether the box goes on at all, and whether that has to be asked again.
    let on = true;
    let asks = goesOn !== undefined;
    const judge = () => {
      resting = undefined;
      verdict = { ...extentOf(scroller, axis), fits: fitsWithoutTargets(scroller, axis) };
    };
    const update = () => {
      frame = 0;
      if (goesOn && asks && scroller.dataset.scrolling === undefined) {
        on = goesOn(scroller);
        asks = false;
      }
      const { visible, total } = extentOf(scroller, axis);
      const over = total - visible;
      if (over <= 1 || over > TARGET_REACH || !drawsTargets(scroller)) {
        clearTimeout(resting);
        resting = undefined;
        verdict = { visible, total, fits: over <= 1 };
      } else if (!verdict) judge();
      else {
        // The last verdict holds while sizes change (a sidebar's glide), until they rest.
        const moved = verdict.visible !== visible || verdict.total !== total;
        if (sized || (moved && resting === undefined)) {
          clearTimeout(resting);
          resting = setTimeout(() => {
            judge();
            schedule();
          }, SIZES_REST);
        }
      }
      sized = false;
      // Read from the right, a box counts its way back in negative numbers: its start is still
      // where nothing has been scrolled past.
      const start = Math.abs(axis === "x" ? scroller.scrollLeft : scroller.scrollTop);
      const overflow =
        !on || verdict?.fits
          ? ""
          : [start > 1 ? "start" : "", start + visible < total - 1 ? "end" : ""]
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
    const scrolling = scrollingFlag(scroller, SCROLLING_HOLD, () => {
      if (asks) schedule();
    });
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
    const changed = () => {
      sized = true;
      asks = goesOn !== undefined;
      schedule();
    };
    const arrived = ({ target }: Event) => {
      if (target === scroller) changed();
    };
    if (goesOn) scroller.addEventListener("transitionend", arrived);
    const observer = new ResizeObserver(changed);
    observer.observe(scroller);
    // Also what joins later (rows that load, a form that opens): observing a child twice does
    // nothing, so every change of the list watches them all again.
    const watch = () => {
      for (const child of scroller.children) observer.observe(child);
      changed();
    };
    watch();
    const joined = new MutationObserver(watch);
    joined.observe(scroller, { childList: true });
    const leaveFocus = axis === "x" ? keepFocusClear(scroller) : undefined;
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(live);
      scroller.removeAttribute("data-scroll-live");
      clearTimeout(resting);
      scrolling.stop();
      scroller.removeEventListener("scroll", scrolled);
      scroller.removeEventListener("blur", schedule);
      scroller.removeEventListener("transitionend", arrived);
      observer.disconnect();
      joined.disconnect();
      leaveFocus?.();
      if (focusable) scroller.removeAttribute("tabindex");
    };
  }, [ref, axis, mounted, focusable, goesOn]);
}
