/**
 * The ordered scale: parts of one whole that follow one another (soon, later, much later) in one
 * colour of falling strength, as a `SegmentedBar` with `scale="ordered"` draws them and a
 * `SeriesSwatch` repeats them. The first part is the charts' accent (series 1), the next ones step
 * towards the surface they stand on. Pure and server-safe.
 *
 * Mixed in OKLab where it is used, from the ground's accent and `--surface-below`, so a step is
 * opaque and right on a page, on a card and on a ground of its own.
 */

import { type SeriesPaint, seriesPaint } from "./series-color";

/**
 * How much of the accent each part keeps, in percent, by how many parts there are. Three are
 * Justin's (2026-12-24); the others keep to the same way down.
 *
 * Between 75 and 88 neither the light nor the dark text reads at 4.5:1 on some surface, so no step
 * lies there, and six parts begin with a wider step than they go on with. Checked on every surface
 * of every ground in `tokens.test.ts`, with how far neighbours stand apart.
 */
export const ORDERED_SHARES: Record<number, readonly number[]> = {
  1: [100],
  2: [100, 45],
  3: [100, 55, 28],
  4: [100, 70, 46, 24],
  5: [100, 74, 56, 38, 21],
  6: [100, 74, 60, 46, 32, 18],
};

/** How much of the accent a part keeps that steps back while another one is pointed at. */
export const ORDERED_QUIET = 8;

const mixed = (share: string) =>
  `color-mix(in oklab, var(--lf-series-1) ${share}, var(--surface-below))`;

/**
 * What step `step` of `of` is painted with, counted from 1: its fill, and the text that reads on
 * it. The first is series 1 itself. Past the sixth every part wears the sixth, as with the series
 * colours: more is a table.
 */
export function orderedPaint(step: number, of: number): SeriesPaint {
  const whole = (value: number, most: number) =>
    Number.isFinite(value) ? Math.min(Math.max(1, Math.trunc(value)), most) : 1;
  const shares = ORDERED_SHARES[whole(of, 6)]!;
  const share = shares[whole(step, shares.length) - 1]!;
  if (share === 100) return seriesPaint(1);
  // On Indigo the steps go less far down (`--lf-ordered-reach`), or no text would read on them.
  return {
    fill: mixed(`calc(100% - ${100 - share}% * var(--lf-ordered-reach))`),
    on: "var(--lf-on-ordered)",
  };
}

/**
 * A part that steps back while another one is pointed at: one wash, fainter than the last step.
 * Not the part's own colour made see-through, as the series colours do it: a strong part at a
 * third of its strength still outweighs a pale one that is pointed at.
 */
export const orderedQuietPaint: SeriesPaint = {
  fill: mixed(`${ORDERED_QUIET}%`),
  on: "var(--lf-text-body)",
};
