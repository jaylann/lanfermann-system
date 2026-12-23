import type { CSSProperties } from "react";

/**
 * A lane: a layer as large as the plot, moved by `translate` so that its bottom right corner
 * stands where a mark belongs. What it carries is placed at that corner (`absolute right-0
 * bottom-0`). A `translate` in percent is a share of the lane, so of the plot: the place is
 * right at every width without measuring, the server draws it, and moving it is a transform
 * the compositor runs (DESIGN.md: "A place is a share, not a length").
 *
 * The corner is the bottom right one so a lane only ever reaches past the plot upwards and to
 * the left: overflow there never adds to the room a scrolling page has.
 */
export const lane = "pointer-events-none absolute inset-0";

/**
 * The `translate` of a lane whose corner stands at `x` (0 at the left, 1 at the right) and
 * `up` (0 at the bottom, 1 at the top). Leave one out to keep that axis still.
 */
export function laneAt(x?: number, up?: number): CSSProperties {
  const across = x === undefined ? "0%" : `${round((x - 1) * 100)}%`;
  const along = up === undefined ? "0%" : `${round(-up * 100)}%`;
  return { translate: `${across} ${along}` };
}

/**
 * The `translate` of a label that hangs from its mark at `x` and stays inside the plot: at the
 * left edge it starts at its mark, at the right edge it ends there, and in between it slides
 * along itself by the same share. Set on the label, which stands at its lane's corner.
 */
export function labelAlong(x: number): CSSProperties {
  return { translate: `${round((1 - x) * 100)}% 0` };
}

/**
 * The `translate` of a mark that stands centred on its mark at `x` (a flag on its hairline) and,
 * by the right edge, slides along so it never reaches past the plot: the smaller of half its
 * width and the room to the plot's edge. Set on the mark, at its lane's corner, inside a plot
 * that is a size container (`@container`), whose width `cqw` is.
 */
export function centredAlong(x: number): CSSProperties {
  return { translate: `min(50%, ${round((1 - x) * 100)}cqw) 0` };
}

/**
 * The `translate` of a label that stands centred under its mark at `x`, and by either edge no
 * further out than the plot: for one that is read against marks of the same days, where a label
 * that slides along itself (`labelAlong`) would stand off its own. Inside a size container.
 */
export function heldAlong(x: number): CSSProperties {
  const [before, after] = [round(x * 100), round((1 - x) * 100)];
  return { translate: `clamp(100% - ${before}cqw, 50%, ${after}cqw) 0` };
}

/**
 * The plot a readout with a caller's own lines stands in (`details`), as it was when the pointer
 * or the keys last reached it, in px of the page: how wide it is, what lies before it (the axis'
 * column), and how much there is over it to stand in, up to the window's top or to that of a box
 * that cuts off what leaves it.
 */
export type ReadoutPlot = { width: number; before: number; room: number };

/**
 * Read from the plot itself, whose offset parent is the box that also holds the axis. `cut` is
 * where what stands over it is cut off.
 */
export function readoutPlot(plot: HTMLElement, cut = cutAt(plot)): ReadoutPlot {
  const box = plot.getBoundingClientRect();
  const width = plot.offsetWidth;
  // A box is given in px of the window, which differ from the page's own under `zoom`.
  const zoom = width > 0 ? box.width / width : 1;
  return { width, before: plot.offsetLeft, room: Math.round((box.top - cut) / zoom) };
}

/** Where what stands over `element` is cut off, in px of the window: a box that scrolls, or 0. */
function cutAt(element: HTMLElement): number {
  let top = 0;
  for (let up = element.parentElement; up && up !== document.body; up = up.parentElement) {
    if (getComputedStyle(up).overflowY === "visible") continue;
    top = Math.max(top, up.getBoundingClientRect().top + up.clientTop);
  }
  return top;
}

/** The same, under the bar of an app's page (`AppShellBar`), which lies over what scrolls. */
export function coveredTo(element: HTMLElement): number {
  const bar = element
    .closest('[data-slot="app-shell"]')
    ?.querySelector('[data-slot="app-shell-bar"]');
  return Math.max(cutAt(element), bar?.getBoundingClientRect().bottom ?? 0);
}

/**
 * Whether a readout `width` px wide stands above its plot, as a `Tracker`'s does over its strip,
 * and not beside its mark: where half the plot does not hold it (a phone, a card in three
 * columns), it would lie over the marks and under the finger on them. `beside` is the least share
 * of the plot any of its marks leaves it: half, but less where a mark is as wide as a band.
 */
export function standsAbove(plot: ReadoutPlot, width: number, beside = 0.5): boolean {
  return plot.width * beside < width + 12;
}

/** What parts a readout from what it stands over, and from the window's edge, in px. */
const GAP = 8;

/**
 * The place of a readout above its plot, at the top right corner of its lane at `x`: centred on
 * its mark, kept between the chart's two edges (the axis' column is part of it), 8px over the plot
 * or over a `strip` of that many px it keeps for its flags, and no higher than 8px under where it
 * would be cut off: a taller one slides down over the plot rather than out of sight. In percent of
 * itself, so it holds while the sheet eases to a new size. The plot is a size container
 * (`@container`), whose width `cqw` is.
 */
export function aboveAlong(x: number, { before, room }: ReadoutPlot, strip = 0): CSSProperties {
  const left = `calc(100% - ${round(x * 100)}cqw - ${before}px)`;
  return {
    // Room for its width as well (`Readout`): the axis' column is free above the plot.
    "--readout-before": `${before}px`,
    translate: `clamp(${left}, 50%, ${round((1 - x) * 100)}cqw) max(calc(-100% - ${strip + GAP}px), ${GAP - room}px)`,
  } as CSSProperties;
}

/** Edges in px of the page, from a plot's top left corner. */
export type Edges = { left: number; right: number; top: number; bottom: number };

/** Where `aboveAlong` puts a readout of a known size, for what has to know what it lies on. */
export function edgesAbove(
  x: number,
  size: { width: number; height: number },
  { width, before, room }: ReadoutPlot,
  strip = 0,
): Edges {
  const right =
    x * width +
    Math.max(size.width - x * width - before, Math.min(size.width / 2, (1 - x) * width));
  const top = Math.max(-size.height - strip - GAP, GAP - room);
  return { left: right - size.width, right, top, bottom: top + size.height };
}

export const overlap = (a: Edges, b: Edges): boolean =>
  a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

const round = (value: number) => Math.round(value * 1000) / 1000;
