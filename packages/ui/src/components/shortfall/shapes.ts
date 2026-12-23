/**
 * The outlines of a `Shortfall`, as CSS: every place is a share of the box and some px, mixed, so
 * nothing is measured, the server draws the final picture, and CSS moves an outline by itself between
 * two of the same commands (Safari does not do that for the path of an SVG). Pure and server-safe.
 */

import { fixed } from "@/internal/chart/fixed";

/** A place along the bar: a share of its length, and px on top. */
export type Place = { share: number; px: number };

/** A length in CSS. Always both units, so a place moves evenly from any other. */
export const loose = ({ share, px }: Place) => `calc(${fixed(share * 100)}% + ${fixed(px)}px)`;

/** The same on the nearest pixel of the screen (`--shortfall-pixel`), for an edge that has to be sharp. */
export const css = (place: Place) => `round(${loose(place)}, var(--shortfall-pixel))`;

/** A place `more` away from another, by a length in CSS. */
export const beside = (place: Place, more: string) => `calc(${css(place)} + ${more})`;

export const px = (value: number): Place => ({ share: 0, px: value });

/** The way a bar runs: along x with its bands down, or up y with its bands to the right. */
export type Way = "along" | "up";

/**
 * A stretch of a bar from `from` to `to`, cut out of a box as large as the whole bar. Never thinner
 * than `least` px: a step that brings anything is seen.
 */
export function stretch(
  from: Place,
  to: Place,
  way: Way,
  { least = 0, round = 0 }: { least?: number; round?: number } = {},
): string {
  const start = css(from);
  const end = `max(${css(to)}, ${css({ ...from, px: from.px + least })})`;
  const edges =
    way === "along"
      ? `0px calc(100% - ${end}) 0px ${start}`
      : `calc(100% - ${end}) 0px ${start} 0px`;
  return `inset(${edges} round ${fixed(round)}px)`;
}

/**
 * How wide a band counts when it is bent: the thinnest would dry up on the way, and a wide one stays
 * wide enough by itself, so its edges run together.
 */
const BENT = { least: 3, most: 8 } as const;

/**
 * How much later than its fellows each edge of a band bends, in px along its way, so that a band stays
 * about as wide where it runs across as at its ends. Two edges that bend at the same place come close
 * where they are steep, the closer the further they run; so the edges of all bands that turn the same
 * way bend one after the other, as lanes in a curve do: the inner one first. Where the way is too
 * short for that, all of them take less. `start` and `end` are a band's edges at the bar, `to` the
 * middle of its chip.
 */
export function bends(
  bands: readonly { start: number; end: number; to: number }[],
  reach: number,
): [start: number, end: number][] {
  const found: [number, number][] = bands.map(() => [0, 0]);
  const turn = (indexes: number[], [first, second]: readonly [0 | 1, 0 | 1]) => {
    let late = 0;
    for (const index of indexes) {
      const { start, end, to } = bands[index]!;
      // How steep the curve of `band` is at its middle.
      const angle = Math.atan((2.2 * Math.abs(to - (start + end) / 2)) / reach);
      found[index]![first] = late;
      late += Math.min(BENT.most, Math.max(BENT.least, end - start)) * Math.tan(angle / 2) * 1.33;
      found[index]![second] = late;
      late += 1;
    }
    const scale = Math.min(1, (0.6 * reach) / late);
    for (const index of indexes)
      found[index] = found[index]!.map((edge) => (edge - late / 2) * scale) as [number, number];
  };
  const order = bands.map((_, index) => index).sort((a, b) => bands[a]!.start - bands[b]!.start);
  const further = (index: number) =>
    bands[index]!.to >= (bands[index]!.start + bands[index]!.end) / 2;
  turn(order.filter(further).reverse(), [1, 0]);
  turn(
    order.filter((index) => !further(index)),
    [0, 1],
  );
  return found;
}

/**
 * How much of a band's bend the inner edge of its lit `part` takes (0 to 1), so that a thin lit part of a
 * wide band stays about as wide on its way as a band of its own would. In a thin band both parts keep
 * their share.
 */
export function bentOf(part: number, width: number): number {
  if (width <= 2 * BENT.least) return part;
  const counted = (wide: number) => Math.min(BENT.most, Math.max(BENT.least, wide));
  return part > 0 ? Math.min(1, Math.max(part, counted(part * width) / counted(width))) : 0;
}

/** An edge of a band: where it leaves the bar, where it meets the chip, and how late it bends. */
export type Edge = { bar: string; chip: string; late: number };

/**
 * A band from a stretch of the bar to its chip: it leaves the bar level, bends once, arrives level and
 * runs on under the chip's round. `reach` is how far it runs in px, up to the chip's edge, and `past`
 * how far under it. In a browser without `shape()` it is `straight`.
 */
export function band(
  first: Edge,
  second: Edge,
  { reach, past, way }: { reach: number; past: number; way: Way },
): { bent: string; straight: string } {
  const point = (along: string, across: number) =>
    way === "along" ? `${along} ${fixed(across)}px` : `${fixed(across)}px ${along}`;
  // Two curves that turn a little past the middle: gentle at both ends, and clear of each other.
  const out = reach * 0.55;
  const back = reach * 0.45;
  return {
    bent: [
      `shape(from ${point(first.bar, 0)}`,
      `curve to ${point(first.chip, reach)} with ${point(first.bar, out + first.late)} / ${point(first.chip, back + first.late)}`,
      `line to ${point(first.chip, reach + past)}`,
      `line to ${point(second.chip, reach + past)}`,
      `line to ${point(second.chip, reach)}`,
      `curve to ${point(second.bar, 0)} with ${point(second.chip, back + second.late)} / ${point(second.bar, out + second.late)}`,
      "close)",
    ].join(", "),
    straight: `polygon(${[
      point(first.bar, 0),
      point(first.chip, reach),
      point(first.chip, reach + past),
      point(second.chip, reach + past),
      point(second.chip, reach),
      point(second.bar, 0),
    ].join(", ")})`,
  };
}
