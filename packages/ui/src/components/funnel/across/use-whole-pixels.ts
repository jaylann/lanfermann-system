import { type RefObject, useEffect, useRef } from "react";

const sides = ["top", "right", "bottom", "left"] as const;

/**
 * How far a place is from the nearest whole pixel of a screen with `dots` of them to a px, in steps of
 * 1/64 px, which engines lay out in: anything between two of those is cut off to the lower one.
 */
export function toWhole(place: number, dots: number): number {
  return Math.round((Math.round(place * dots) / dots - place) * 64) / 64 || 0;
}

const cellsOf = (root: HTMLElement) =>
  root.querySelectorAll<HTMLElement>('[data-slot="funnel-river-cell"]');

/** Tells each cell of a river how far its sides are from whole pixels. */
function settle(root: HTMLElement) {
  const dots = window.devicePixelRatio || 1;
  // Drawn larger or smaller as a whole (a slide, a dialog coming in), its px are no pixels.
  const isScaled = Math.abs(root.getBoundingClientRect().width - root.offsetWidth) > 1;
  // Those of the figure that is hidden have no box.
  const boxes = [...cellsOf(root)].flatMap((cell) =>
    cell.offsetParent ? [{ cell, box: cell.getBoundingClientRect() }] : [],
  );
  for (const { cell, box } of boxes) {
    for (const side of sides) {
      const off = `${isScaled ? 0 : toWhole(box[side], dots)}px`;
      const name = `--snap-${side}`;
      if (cell.style.getPropertyValue(name) !== off) cell.style.setProperty(name, off);
    }
  }
}

/**
 * Lays the water of a river on whole pixels of the screen. Its columns are as wide as they come out,
 * so a line between two of them stands anywhere between two pixels, and an outline is not moved to
 * the nearest one as a box is: a 1px edge is then two soft ones. Each cell learns how far its sides
 * are off (`--snap-*`, less than half a pixel) and its pieces are drawn so much larger or smaller.
 * Neighbours share a side, so they move together. Nothing is laid out again, and without script the
 * river is the same, only softer.
 */
export function useWholePixels(river: RefObject<HTMLElement | null>) {
  const watch = useRef<{ observer: ResizeObserver; cells: WeakSet<HTMLElement> } | null>(null);
  useEffect(() => {
    const root = river.current;
    if (!root) return;
    const observer = new ResizeObserver(() => settle(root));
    watch.current = { observer, cells: new WeakSet() };
    // It is moved by what grows above it and by a window it is centred in: both make one of the
    // boxes around it larger or smaller, where it stays as large as it is.
    for (let box: HTMLElement | null = root; box; box = box.parentElement) observer.observe(box);
    return () => observer.disconnect();
  }, [river]);
  // After every render: a stream that had no water may have a cell now.
  useEffect(() => {
    if (!river.current || !watch.current) return;
    const { observer, cells } = watch.current;
    for (const cell of cellsOf(river.current)) {
      if (cells.has(cell)) continue;
      cells.add(cell);
      observer.observe(cell);
    }
  });
}
