/**
 * Where the figures of the clearest stretches find room in the plot of a `RateChart`. Pure.
 */

import { tabular, textWidth } from "@/internal/text-width";

import { type Read, runsOf, says } from "./rate-reading";

/** The room a figure takes across, and how far it stands from its mark, in px. */
export const FIGURE = 44;
export const OUT = 10;
/**
 * The room over and under the line, in px: a figure stands past the furthest mark of either side, and
 * under the lowest one it clears what stands below the plot.
 */
export const INSET = { top: OUT + 14, bottom: OUT + 18 };

/** Two figures no further apart than this in height stand beside one another, in px. */
const LEVEL = 20;

/** The widths of the plot a figure can wait for, in px; `RateMarks` has a class for each. */
export const FIGURE_WIDTHS = [0, 288, 448, 640, 832] as const;
/** The narrowest plot there is, about: a small phone's. */
const NARROWEST = 240;

/** A figure written into the plot. */
export type Figured = {
  one: Read;
  side: "above" | "below";
  /** The width of the plot from which on it shows. */
  from: (typeof FIGURE_WIDTHS)[number];
  /** How far it may reach before and after its mark, as shares of the width. */
  free: readonly [before: number, after: number];
};

/** The room every one of `texts` has in the plot: `FIGURE`, or more for „124,5 %“. */
export const figureWidth = (texts: readonly string[]): number =>
  Math.max(FIGURE, ...texts.map((text) => textWidth(tabular(text), 12)));

/** How far a figure stands aside from the middle of its mark in a plot `width` px wide, in px. */
export const asideOf = ([before, after]: Figured["free"], width: number, wide = FIGURE): number =>
  Math.min(Math.max(0, wide / 2 - before * width), after * width - wide / 2);

/** How high a figure is, and how near a line may come to it, in px. */
const [HIGH, CLEAR] = [12, 2];

/**
 * The stretches whose figure a level `at` (0 at the foot of the plot, 1 at its head) would run through,
 * or between it and its mark, where the figure would read as the level's.
 */
export function struckBy(
  at: number,
  figures: readonly Figured[],
  up: (share: number) => number,
  height: number,
): number[] {
  return figures.flatMap(({ one, side }) => {
    const out = (at - up(one.share!)) * height * (side === "above" ? 1 : -1);
    return out > 1 && out < OUT + HIGH + CLEAR ? [one.index] : [];
  });
}

/**
 * The figures written into the plot: of every run beyond chance the one furthest out, where neither
 * the line nor the ground of chance nor another figure is in its way. It stands aside where only one
 * of its sides is free. One that needs a wider plot shows from there on, one that never has room
 * does not: the readout says it.
 *
 * `up` places a share in the plot (0 at its foot, 1 at its head), which is `height` px high. A figure
 * is `wide` px wide (`figureWidth`).
 */
export function figuresOf(
  stretches: readonly Read[],
  up: (share: number) => number,
  height: number,
  wide = FIGURE,
): Figured[] {
  const placed: Figured[] = [];
  for (const side of ["above", "below"] as const) {
    const way = side === "above" ? 1 : -1;
    const out = (one: Read) => way * up(one.share!);
    /** How far out chance reaches at a stretch, on this side. */
    const edge = ({ room }: Read) =>
      room ? way * up(side === "above" ? room.high : room.low) : null;
    /** How far it is from a mark to what is in the way of its figure, on either side of it. */
    const freeOf = (one: Read): Figured["free"] => {
      const free: [number, number] = [one.x, 1 - one.x];
      const keep = (x: number) => {
        const after = x > one.x ? 1 : 0;
        free[after] = Math.min(free[after], Math.abs(x - one.x));
      };
      for (const other of stretches) {
        if (!says(other) || out(other) <= out(one)) continue;
        // The line climbs past this height only after the stretch before the higher one.
        const step = other.index < one.index ? 1 : -1;
        const before = stretches[other.index + step]!;
        if (before === one) free[step === 1 ? 0 : 1] = 0;
        else keep(before.x);
      }
      // Nor does it lie on the ground, which may reach further out beside it.
      const past = out(one) + OUT / height;
      for (const step of [-1, 1]) {
        for (let next = one.index + step; stretches[next]; next += step) {
          const [from, to] = [edge(stretches[next - step]!), edge(stretches[next]!)];
          if (to === null || to <= past) continue;
          const [a, b] = [stretches[next - step]!.x, stretches[next]!.x];
          keep(a + (from === null ? 0.5 : (past - from) / (to - from)) * (b - a));
          break;
        }
      }
      return free;
    };
    const own: Figured[] = [];
    const peaks = runsOf(stretches.filter(({ verdict }) => verdict === side))
      .map((run) => run.reduce((far, one) => (out(one) > out(far) ? one : far)))
      .sort((a, b) => out(b) - out(a));
    for (const one of peaks) {
      const free = freeOf(one);
      const has = (from: number) => {
        const width = Math.max(from, NARROWEST);
        return (
          (free[0] + free[1]) * width >= wide &&
          own.every(
            (other) =>
              other.from > from ||
              Math.abs(out(other.one) - out(one)) * height > LEVEL ||
              Math.abs(
                (other.one.x - one.x) * width +
                  asideOf(other.free, width, wide) -
                  asideOf(free, width, wide),
              ) >= wide,
          )
        );
      };
      const from = FIGURE_WIDTHS[FIGURE_WIDTHS.findLastIndex((width) => !has(width)) + 1];
      if (from !== undefined) own.push({ one, side, from, free });
    }
    placed.push(...own);
  }
  return placed;
}
