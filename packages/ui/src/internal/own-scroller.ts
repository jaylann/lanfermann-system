import { type RefObject, useLayoutEffect } from "react";

/**
 * The nearest box, from `start` up, that what sticks inside keeps to: any that clips, also one
 * that only hides what leaves it. `null` is the page.
 */
export function boxAround(start: HTMLElement | null): HTMLElement | null {
  for (let box = start; box && box !== document.body; box = box.parentElement) {
    const { overflowY } = getComputedStyle(box);
    if (overflowY !== "visible" && overflowY !== "clip") return box;
  }
  return null;
}

/** Whether a box lies inside its app shell's page: the shell's bar is then not over it. */
export function clearOfBar(box: HTMLElement): boolean {
  const page = box.closest('[data-slot="app-shell-page"]');
  return page !== null && page !== box;
}

/** Calls `update` when one of the boxes from `start` up changes its size; never on a scroll. */
export function watchBoxes(start: HTMLElement | null, update: () => void): () => void {
  const sized = new ResizeObserver(update);
  for (let box = start; box && box !== document.body; box = box.parentElement) sized.observe(box);
  return () => sized.disconnect();
}

const HEIGHT = "--own-scroller-height";
const INSET = "--own-scroller-inset";

/**
 * The most a box that scrolls can show at once: its height with more in it than it can show. One
 * that only hides says nothing: a folding panel's height is on its way from 0.
 */
function fullHeight(box: HTMLElement, column: HTMLElement): string {
  const { overflowY } = getComputedStyle(box);
  if (overflowY !== "auto" && overflowY !== "scroll") return "";
  const { marginBottom } = column.style;
  column.style.marginBottom = "100vh";
  const height = box.clientHeight;
  column.style.marginBottom = marginBottom;
  return `${height}px`;
}

/**
 * Tells a column that sticks beside the page's content (`StickyRail`, `StickyDetailPane`) about the
 * box it sticks in, where that is not the page: `data-own-scroller` where the app shell's bar is
 * not over the box, so its height does not count, `--own-scroller-height` for how much the box can
 * show if it scrolls, and `--own-scroller-inset` for its padding, which the browser adds to a
 * sticky offset.
 *
 * The height is the box's greatest, not the one it has: a box that is as tall as what it holds
 * would otherwise shrink with its column, and the column with the box.
 */
export function useOwnScroller(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const column = ref.current;
    if (!column) return;
    let seen: { box: HTMLElement | null; height: number; inset: string } | undefined;
    const update = () => {
      // Hidden, the column cannot tell how much the box can show: asked again when it is back.
      if (column.getClientRects().length === 0) {
        seen = undefined;
        return;
      }
      const box = boxAround(column.parentElement);
      const height = box?.clientHeight ?? 0;
      const inset = box ? getComputedStyle(box).paddingTop : "";
      if (seen && seen.box === box && seen.height === height && seen.inset === inset) return;
      column.toggleAttribute("data-own-scroller", box !== null && clearOfBar(box));
      column.style.setProperty(HEIGHT, box ? fullHeight(box, column) : "");
      column.style.setProperty(INSET, inset);
      seen = { box, height: box?.clientHeight ?? 0, inset };
    };
    const resized = () => {
      seen = undefined;
      update();
    };
    update();
    const unwatch = watchBoxes(column.parentElement, update);
    let frame = 0;
    const own = new ResizeObserver(() => {
      if (!seen) {
        // Back in sight, it may be resized here: watched again a frame later, or its own change
        // would end in an undelivered notification.
        own.disconnect();
        frame = requestAnimationFrame(() => own.observe(column));
      }
      update();
    });
    own.observe(column);
    window.addEventListener("resize", resized);
    return () => {
      unwatch();
      own.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resized);
    };
  }, [ref]);
}
