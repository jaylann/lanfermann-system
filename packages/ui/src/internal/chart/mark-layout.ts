/**
 * Which marks stand over a time chart, and which days share one: two that would touch are one mark.
 *
 * How much room there is depends on the plot's width, which nobody measures: a server draws the
 * final picture. So the marks are laid out once for each of a few widths (`MARK_TIERS`), every
 * different result is drawn, and a container query shows the one for the plot's width
 * (`chart-marks`), as the time axis picks its labels. Each layout is worked out for the narrowest
 * plot of its tier: days only move apart as a plot grows, so what does not touch there never does.
 *
 * Pure and server-safe.
 */

import type { ChartMarker, MarkerFlag } from "./markers";

/** A marker with its place in the caller's list, which says how telling it is. */
type Listed = ChartMarker & { key: number };

/** The narrowest plot of each tier, in px; `chart-marks` in `chart.css` has the same ones. */
export const MARK_TIERS = [200, 240, 280, 330, 390, 460, 560, 680, 820, 1000, 1200] as const;

/** A mark's measures in px: a chip with its symbols side by side (`MarkerLayer`). */
export const MARK = {
  /** Its height, and its width with one symbol. */
  side: 24,
  symbol: 13,
  gap: 6,
  /** A digit or a sign of its count, `text-xs`. */
  digit: 7.5,
  /** The least room between two. */
  apart: 6,
  /** How far one may reach past the plot: one on the first or last day stays centred on it. */
  over: 12,
  /** How far in from its ends its underside is still flat enough for a line to come out of it. */
  round: 7,
} as const;

/** What a mark shows: the markers whose symbols stand in it, and how many more it stands for. */
export type MarkFaces<M> = { shown: readonly M[]; more: number };

/**
 * Up to three different symbols stand side by side. More, or some that are the same, are the first
 * two different ones and a count of the rest („+4“); of one kind only, its symbol and how many.
 */
export function facesOf<M extends ChartMarker>(markers: readonly M[]): MarkFaces<M> {
  const different = markers.filter(
    (marker, index) => markers.findIndex(({ icon }) => icon === marker.icon) === index,
  );
  if (different.length === markers.length && markers.length <= 3)
    return { shown: different, more: 0 };
  if (different.length === 1) return { shown: different, more: markers.length };
  return { shown: different.slice(0, 2), more: markers.length - 2 };
}

/** The count as a mark writes it: „4“ of one kind, „+4“ beside others. */
export const countOf = ({ shown, more }: MarkFaces<unknown>): string | undefined =>
  more === 0 ? undefined : shown.length > 1 ? `+${more}` : String(more);

/** How wide a mark of these markers is, in px. */
export function markWidth(markers: readonly ChartMarker[]): number {
  const faces = facesOf(markers);
  const count = countOf(faces);
  return (
    MARK.side +
    (faces.shown.length - 1) * (MARK.symbol + MARK.gap) +
    (count === undefined ? 0 : MARK.gap + count.length * MARK.digit)
  );
}

/** One mark over the plot: the days it stands for, from left to right. */
export type Mark<M> = {
  /** Its middle, as a share of the plot's width; by an edge it is drawn further in. */
  x: number;
  days: readonly MarkerFlag<M>[];
  /** What happened on them, in the caller's order: the first ones show their symbols. */
  markers: readonly M[];
  /** A day lies past its flat underside: a bracket carries the days' lines. */
  bracket: boolean;
};

/** The marks for one or more tiers, by their place in `MARK_TIERS`. */
export type MarkLayout<M> = { tiers: readonly number[]; marks: readonly Mark<M>[] };

/** Where a mark's middle is drawn in a plot `width` px wide: its own, kept near the plot. */
function drawnAt(x: number, half: number, width: number): number {
  const inset = half - MARK.over;
  return Math.min(width - inset, Math.max(inset, x * width));
}

function layoutFor<M extends Listed>(
  flags: readonly MarkerFlag<M>[],
  xs: readonly number[],
  tier: number,
): Mark<M>[] {
  const width = MARK_TIERS[tier]!;
  const middle = (days: readonly MarkerFlag<M>[]) =>
    (xs[days[0]!.index]! + xs[days.at(-1)!.index]!) / 2;
  // Which symbols it shows depends on the order, how wide it is does not.
  const half = (days: readonly MarkerFlag<M>[]) =>
    markWidth(days.flatMap(({ markers }) => markers)) / 2;
  const edge = (days: readonly MarkerFlag<M>[], side: 1 | -1) =>
    drawnAt(middle(days), half(days), width) + side * half(days);

  const groups = flags.map((flag) => [flag]);
  for (let at = 0; at + 1 < groups.length;) {
    const [one, next] = [groups[at]!, groups[at + 1]!];
    if (edge(next, -1) - edge(one, 1) >= MARK.apart) {
      at++;
      continue;
    }
    groups.splice(at, 2, [...one, ...next]);
    // The joined one is wider: it may reach the one before it now.
    at = Math.max(0, at - 1);
  }

  // At the wide end of the tier its days stand furthest apart, so furthest from its middle.
  const widest = MARK_TIERS[tier + 1] ?? width * 1.5;
  return groups.map((days) => {
    const x = middle(days);
    const reach = half(days) - MARK.round;
    return {
      x,
      days,
      markers: days.flatMap(({ markers }) => markers).toSorted((a, b) => a.key - b.key),
      bracket: days.some(
        ({ index }) =>
          Math.abs(xs[index]! * widest - drawnAt(x, half(days), widest)) > Math.max(0, reach),
      ),
    };
  });
}

/** The marks of a chart's flags, for every width; tiers that come out the same share a layout. */
export function layMarks<M extends Listed>(
  flags: readonly MarkerFlag<M>[],
  xs: readonly number[],
): MarkLayout<M>[] {
  if (flags.length === 0) return [];
  const layouts: { tiers: number[]; marks: Mark<M>[]; same: string }[] = [];
  MARK_TIERS.forEach((_, tier) => {
    const marks = layoutFor(flags, xs, tier);
    const same = marks
      .map(
        ({ days, bracket }) => `${days.map(({ index }) => index).join(" ")}${bracket ? "⎴" : ""}`,
      )
      .join("|");
    const known = layouts.find((layout) => layout.same === same);
    if (known) known.tiers.push(tier);
    else layouts.push({ tiers: [tier], marks, same });
  });
  return layouts.map(({ tiers, marks }) => ({ tiers, marks }));
}
