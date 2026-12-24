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

import { MASK_LENGTH } from "@/components/masked/masked-glyphs";

import type { ChartMarker, MarkerFlag } from "./markers";

/** A marker with its place in the caller's list, which says how telling it is. */
type Listed = ChartMarker & { key: number };

/** What is drawn of a `value`: glyphs, as many for each, where it is `masked`. */
type Valued = ChartMarker & { masked?: boolean };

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
  /** The furthest one stands aside of its day to leave a neighbour room for its count. */
  aside: 8,
  /** How much larger one is while it is read (`MarkChip`). */
  lit: 1.06,
} as const;

/** What a mark shows: the markers whose symbols stand in it, and how many more it stands for. */
export type MarkFaces<M> = {
  shown: readonly M[];
  more: number;
  /** `more` counts what else there is, not how many there are of the one symbol. */
  besides?: boolean;
};

/**
 * Up to three different symbols stand side by side. More, or some that are the same, are the first
 * two different ones and a count of the rest („+4“); of one kind only, its symbol and how many.
 * Those that count for less (`minor`) lend no symbol where one that counts is there: they are „+8“.
 */
export function facesOf<M extends ChartMarker>(markers: readonly M[]): MarkFaces<M> {
  const main = markers.filter(({ minor }) => !minor);
  const told = main.length > 0 ? main : markers;
  const rest = markers.length - told.length;
  const different = told.filter(
    (marker, index) => told.findIndex(({ icon }) => icon === marker.icon) === index,
  );
  if (different.length === told.length && told.length <= (rest > 0 ? 2 : 3))
    return { shown: different, more: rest, ...(rest > 0 && { besides: true }) };
  if (different.length === 1 && rest === 0) return { shown: different, more: markers.length };
  const shown = different.slice(0, 2);
  return {
    shown,
    more: markers.length - shown.length,
    ...(rest > 0 && { besides: true }),
  };
}

/** The count as a mark writes it: „4“ of one kind, „+4“ beside others. */
export const countOf = ({ shown, more, besides }: MarkFaces<unknown>): string | undefined =>
  more === 0 ? undefined : shown.length > 1 || besides ? `+${more}` : String(more);

/** How wide a mark of these markers is, in px. */
export function markWidth(markers: readonly Valued[]): number {
  const faces = facesOf(markers);
  const count = countOf(faces);
  // Each symbol is followed by what it did, where that is told.
  const values = faces.shown.reduce(
    (sum, { value, masked }) =>
      sum + (value === undefined ? 0 : 5 + (masked ? MASK_LENGTH : value.length) * MARK.digit),
    0,
  );
  return (
    MARK.side +
    values +
    (faces.shown.length - 1) * (MARK.symbol + MARK.gap) +
    (count === undefined ? 0 : MARK.gap + count.length * MARK.digit) +
    // A line parts the count from a value.
    (count === undefined || values === 0 ? 0 : MARK.gap + 1)
  );
}

/** One mark over the plot: the days it stands for, from left to right. */
export type Mark<M> = {
  /** Its middle, as a share of the plot's width; by an edge it is drawn further in. */
  x: number;
  /** How far aside of there it stands, in px: 0 unless a neighbour's count needs the room. */
  shift: number;
  days: readonly MarkerFlag<M>[];
  /** What happened on them, in the caller's order: the first ones show their symbols. */
  markers: readonly M[];
  /**
   * A bracket carries the days' lines. Where some days have no mark (`all`), over every mark of
   * several days, however wide the plot: its count takes in what lies between them. Elsewhere only
   * where a day lies past its flat underside.
   */
  bracket: boolean;
};

/** The marks for one or more tiers, by their place in `MARK_TIERS`. */
export type MarkLayout<M> = { tiers: readonly number[]; marks: readonly Mark<M>[] };

/** Where a mark's middle is drawn in a plot `width` px wide: its own, kept near the plot. */
function drawnAt(x: number, half: number, width: number): number {
  const inset = half - MARK.over;
  return Math.min(width - inset, Math.max(inset, x * width));
}

/**
 * Values stand in the marks while each of them has room. Where a shared mark would leave one out,
 * its days say only what happened, so no value is hidden behind a count; without them the marks are
 * narrower and may stand apart again.
 */
function layoutFor<M extends Listed>(
  flags: readonly MarkerFlag<M>[],
  xs: readonly number[],
  tier: number,
  all: readonly MarkerFlag<M>[],
): Mark<M>[] {
  const marks = joinedFor(flags, xs, tier, all);
  const hidden = marks.flatMap(({ days, markers }) => {
    const told = facesOf(markers).shown.filter(({ value }) => value !== undefined).length;
    const due = markers.filter(({ value, minor }) => value !== undefined && !minor).length;
    return told < due ? days : [];
  });
  if (hidden.length === 0) return marks;
  const bare = flags.map((flag) =>
    hidden.includes(flag)
      ? { ...flag, markers: flag.markers.map((marker) => ({ ...marker, value: undefined })) }
      : flag,
  );
  return layoutFor(bare, xs, tier, all);
}

/** Marks with a width, from left to right, each with where it may stand; all in px. */
type Box = { half: number; own: number; low: number; high: number };

/**
 * Where marks stand that may give way a little: each as near its own place as the others let it, and
 * two that need more room share the way. Or, where there is no room, the first and last of those that
 * press on each other.
 */
function giveWay(boxes: readonly Box[]): { at: number[] } | { from: number; to: number } {
  const need = (at: number) => boxes[at]!.half + MARK.apart + boxes[at + 1]!.half;
  const least: number[] = [];
  for (const [at, { low, high }] of boxes.entries()) {
    least.push(at === 0 ? low : Math.max(low, least[at - 1]! + need(at - 1)));
    if (least[at]! <= high) continue;
    let from = at;
    while (from > 0 && least[from]! > boxes[from]!.low) from--;
    return { from, to: at };
  }
  const most = boxes.map(({ high }) => high);
  for (let at = boxes.length - 2; at >= 0; at--)
    most[at] = Math.min(most[at]!, most[at + 1]! - need(at));
  // Pushed on from the left, and pushed back from the right: halfway, both have given the same.
  const on = boxes.map(({ own }) => own);
  const back = [...on];
  for (let at = 0; at < boxes.length; at++)
    on[at] = Math.min(
      most[at]!,
      at === 0 ? on[at]! : Math.max(on[at]!, on[at - 1]! + need(at - 1)),
    );
  for (let at = boxes.length - 1; at >= 0; at--)
    back[at] = Math.max(
      least[at]!,
      at === boxes.length - 1 ? back[at]! : Math.min(back[at]!, back[at + 1]! - need(at)),
    );
  return { at: on.map((place, at) => (place + back[at]!) / 2) };
}

/**
 * Days whose marks would touch share one. A mark also counts what counts for less on its days and in
 * between, and that count is never left out: without it the mark would say that nothing else was
 * there. Where it needs room, the marks around it stand a few px aside of their days, and where that
 * is not enough, the two with the nearest days join.
 */
function joinedFor<M extends Listed>(
  flags: readonly MarkerFlag<M>[],
  xs: readonly number[],
  tier: number,
  all: readonly MarkerFlag<M>[],
): Mark<M>[] {
  const width = MARK_TIERS[tier]!;
  // In the caller's order, which says whose symbols and values it shows, and so how wide it is.
  const whole = (days: readonly MarkerFlag<M>[]) =>
    [
      ...days.flatMap(({ markers }) => markers),
      ...all
        .filter(({ index }) => index >= days[0]!.index && index <= days.at(-1)!.index)
        .flatMap(({ markers }) => markers.filter(({ minor }) => minor)),
    ].toSorted((a, b) => a.key - b.key);
  const middle = (days: readonly MarkerFlag<M>[]) =>
    (xs[days[0]!.index]! + xs[days.at(-1)!.index]!) / 2;
  const half = (days: readonly MarkerFlag<M>[]) => markWidth(whole(days)) / 2;

  // First as if a day alone had no count: what touches even so is one mark.
  const bare = (days: readonly MarkerFlag<M>[]) =>
    days.length > 1 ? half(days) : markWidth(days[0]!.markers) / 2;
  const edge = (days: readonly MarkerFlag<M>[], side: 1 | -1) =>
    drawnAt(middle(days), bare(days), width) + side * bare(days);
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

  const boxOf = (days: readonly MarkerFlag<M>[]): Box => {
    const [side, place] = [half(days), middle(days)];
    const own = drawnAt(place, side, width);
    const inset = side - MARK.over;
    // Its line still comes out of its flat underside.
    const aside = Math.min(MARK.aside, side - MARK.round);
    return {
      half: side,
      own,
      low: Math.min(own, Math.max(inset, place * width - aside)),
      high: Math.max(own, Math.min(width - inset, place * width + aside)),
    };
  };
  const between = (at: number) => groups[at + 1]![0]!.index - groups[at]!.at(-1)!.index;
  // Without counts of what has no mark, nothing is wider than it was above, and all stand on their days.
  let stand =
    all.length > 0 ? giveWay(groups.map(boxOf)) : { at: groups.map((days) => boxOf(days).own) };
  while (!("at" in stand)) {
    let nearest = stand.from;
    for (let at = stand.from; at < stand.to; at++) if (between(at) < between(nearest)) nearest = at;
    groups.splice(nearest, 2, [...groups[nearest]!, ...groups[nearest + 1]!]);
    stand = giveWay(groups.map(boxOf));
  }
  const places = stand.at;

  // At the wide end of the tier its days stand furthest apart, so furthest from its middle.
  const widest = MARK_TIERS[tier + 1] ?? width * 1.5;
  return groups.map((days, at) => {
    const x = middle(days);
    const reach = half(days) - MARK.round;
    return {
      x,
      shift: places[at]! - drawnAt(x, half(days), width),
      days,
      markers: whole(days),
      bracket:
        all.length > 0
          ? days.length > 1
          : days.some(
              ({ index }) =>
                Math.abs(xs[index]! * widest - drawnAt(x, half(days), widest)) > Math.max(0, reach),
            ),
    };
  });
}

/** A layout for each of `widths`, by their places in it: those that come out the same share one. */
export function byTier<L>(
  widths: readonly number[],
  lay: (width: number, tier: number) => L,
  keyOf: (layout: L) => string,
): { tiers: readonly number[]; layout: L }[] {
  const layouts = new Map<string, { tiers: number[]; layout: L }>();
  widths.forEach((width, tier) => {
    const layout = lay(width, tier);
    const same = layouts.get(keyOf(layout));
    if (same) same.tiers.push(tier);
    else layouts.set(keyOf(layout), { tiers: [tier], layout });
  });
  return [...layouts.values()];
}

/**
 * The marks of a chart's flags, for every width; tiers that come out the same share a layout. `all`
 * holds every flag where only some have a mark: a mark counts the others on its days.
 */
export function layMarks<M extends Listed>(
  flags: readonly MarkerFlag<M>[],
  xs: readonly number[],
  all: readonly MarkerFlag<M>[] = [],
): MarkLayout<M>[] {
  if (flags.length === 0) return [];
  const keyOf = (marks: readonly Mark<M>[]) =>
    marks
      .map(
        ({ days, markers, bracket, shift }) =>
          `${days.map(({ index }) => index).join(" ")}${bracket ? "⎴" : ""}${shift.toFixed(1)}${markers.length}${markers.map(({ value }) => value ?? "").join("")}`,
      )
      .join("|");
  return byTier(MARK_TIERS, (_, tier) => layoutFor(flags, xs, tier, all), keyOf).map(
    ({ tiers, layout }) => ({ tiers, marks: layout }),
  );
}
