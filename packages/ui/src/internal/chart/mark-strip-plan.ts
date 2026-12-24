/**
 * The strip of marks along a plot, for a time that holds more than a row of chips can say: a notch
 * for every day something happened, and a chip only for what counts (a marker that is not `minor`),
 * with its name written out beside it or not.
 *
 * Which chips stand where is `layMarks`, which names `layNames`; here they are put together, once for
 * every width of the plot. `MarkStrip` draws the plan over or under any plot whose points stand at
 * shares of its width.
 *
 * Pure and server-safe.
 */

import type { KeyedMarker } from "./group";
import { layMarks, MARK, type MarkLayout } from "./mark-layout";
import { layNames, MOST_NAMED, NAME, NAME_TIERS, type NameLayout } from "./mark-names";
import { layNotches, type NotchLayout } from "./mark-notches";
import {
  type ChartMarker,
  hasFlag,
  type MarkerFlag,
  type MarkerPlaces,
  type MarkerSpan,
  periodsIn,
  stretchEnds,
} from "./markers";
import { type ChartClock, crossesYear, shortLabel, spanLabel, unitStart } from "./time";

/** What the strip says of what counts: its name as well, or its chip alone. */
export type MarksLook = "names" | "chips";
/** Which edge of the plot it stands at. */
export type MarksSide = "over" | "under";

/** The strip's measures in px, from the plot's edge outwards. */
export const STRIP = {
  /** The notches start this far off the plot, so that they are no ticks of its last line. */
  off: 4,
  /** Where their band ends. */
  band: 12,
  /** Where the chips begin. */
  chip: 16,
  /** The room of a strip without any chip: a little more than its band, for a finger. */
  bare: 24,
} as const;

/** How high the strip is with its chips in one row, and with `rows` rows of names. */
export const stripHeight = (rows = 1): number =>
  STRIP.chip + MARK.side + Math.max(0, rows - 1) * NAME.row;

export type MarkStrip<M> = {
  /** Every day something happened, and what lasted: from its first day to its last. */
  flags: readonly MarkerFlag<M>[];
  spans: readonly MarkerSpan<M>[];
  /** The notches of the days without a chip and of what ends, for every width of the plot. */
  notches: readonly NotchLayout[];
  /** The days with something that counts, and only that of each. */
  told: readonly MarkerFlag<M>[];
  /** Those whose line runs through the plot at rest: none where they would be a fence. */
  ruled: readonly MarkerFlag<M>[];
  chips: readonly MarkLayout<M>[];
  /** For every width of the plot its names, or none: then the chips stand there. */
  names: readonly NameLayout<M>[];
  /**
   * The named ones as a list of their own, where they have no room in the strip, each with its day:
   * with the year, if there are two. Undefined where nothing is named.
   */
  listed: readonly { marker: M; date: string }[] | undefined;
  /**
   * What a list says of when, beside the day of the point at `index`: from when to when it lasted
   * („5. Okt. – 1. Nov.“), or its own day where the point stands for longer („11. Juni“).
   */
  dayOf: (marker: M, index: number) => string | undefined;
  /**
   * The marks of a point as a list that dates them has them. A point that stands for weeks holds
   * several days: they go by the day, and within one in the caller's order, which else would read
   * „30. Okt., 9. Okt.“. On points of a day or less that is the order there is.
   */
  inOrder: (markers: readonly M[]) => readonly M[];
};

/**
 * What the marks of a chart are drawn as, or undefined for a chip on every day, as a chart has them
 * that asks for nothing: a strip is asked for (`marks`, or `under`), or a marker says whether it
 * counts. Names are written out unless the chart wants the chips alone.
 */
export function marksLook(
  markers: readonly ChartMarker[] | undefined,
  marks: MarksLook | undefined,
  side: MarksSide = "over",
): MarksLook | undefined {
  if (marks !== undefined) return marks;
  const asked = side === "under" || markers?.some(({ minor }) => minor !== undefined);
  return asked ? "names" : undefined;
}

const EVERY_WIDTH = NAME_TIERS.map((_, tier) => tier);

/** The points of a chart, oldest first. */
export type StripPoints = {
  /** Their moments on its clock, and their shares of its width. */
  times: readonly number[];
  xs: readonly number[];
  clock: ChartClock;
  /**
   * How far a name may reach past the plot's start, in px: over the numbers of an axis (40) unless
   * said. A plot without one says what there is.
   */
  before?: number;
};

const DAY = 86_400_000;

/** How the marks at `places` say when they were, beside a name and in a list. */
function datesOf<M extends KeyedMarker>(
  places: MarkerPlaces<M>,
  { times, clock }: StripPoints,
  locale: string | undefined,
) {
  // One without a flag is its ground alone, here as anywhere.
  const spans = places.spans.filter(({ marker }) => hasFlag(marker));
  const { interval, zone, read } = clock;
  const [start, end] = [times[0] ?? 0, times.at(-1) ?? 0];
  const withDay = unitStart(start, "day", zone) !== unitStart(end, "day", zone);
  const years = crossesYear(start, end, zone);
  // A point that stands for weeks is not the day a marker on it happened.
  const long =
    interval !== "hour" &&
    times.length > 0 &&
    stretchEnds(times, clock)(0) - unitStart(start, interval, zone) > 1.5 * DAY;
  const ownDay = (marker: M, index: number, withYear = false) => {
    if (marker.on !== undefined || !long) return marker.on;
    const at = read(marker.at);
    // One given as a month, or by its moment alone, may mean the whole of the point.
    const says = typeof marker.at === "string" && marker.at.length >= "2026-11-10".length;
    return at === times[index] && !says
      ? undefined
      : shortLabel(at, "day", { locale, withYear, zone });
  };
  // What lasted says from when to when: in days also on points that stand for longer, and in hours
  // on a chart of hours, unless it lasted whole days.
  const lasted = (marker: M, withYear = false) => {
    if (marker.on !== undefined || !spans.some((span) => span.marker === marker)) return undefined;
    const ends = [read(marker.at), read(marker.until!)];
    const hours = interval === "hour" && ends.some((end) => unitStart(end, "day", zone) !== end);
    return spanLabel(Math.min(...ends), Math.max(...ends), hours ? "hour" : "day", {
      ...{ locale, withDay, withYear, zone },
    });
  };
  /** The day it is written with first, also where a span is given back to front. */
  const dayFrom = ({ at, until }: M) => {
    const ends = [at, until ?? at].map(read).filter(Number.isFinite);
    return unitStart(Math.min(...ends), "day", zone);
  };
  return {
    spans,
    years,
    inOrder: (markers: readonly M[]) =>
      long ? markers.toSorted((a, b) => dayFrom(a) - dayFrom(b)) : markers,
    written: (withYear: boolean) => (marker: M, index: number) =>
      lasted(marker, withYear) ??
      ownDay(marker, index, withYear) ??
      shortLabel(times[index]!, interval, { locale, withDay, withYear, zone }),
    dayOf: (marker: M, index: number) => lasted(marker, years) ?? ownDay(marker, index),
  };
}

/** The days a press opens as a list (`useMarkList`), and how it says when on them something was. */
export type ListedDays<M> = Pick<MarkStrip<M>, "flags" | "dayOf" | "inOrder"> & {
  /** The periods without a flag a day lies in, where the list names them after what happened. */
  periodsAt?: (index: number) => readonly M[];
};

/** Those of a chart whose marks are raised chips on their days, and so have no strip. */
export function raisedDays<M extends KeyedMarker>(
  places: MarkerPlaces<M>,
  points: StripPoints,
  locale?: string,
): ListedDays<M> {
  const { dayOf, inOrder } = datesOf(places, points, locale);
  return {
    flags: places.flags,
    dayOf,
    inOrder,
    periodsAt: (index) => periodsIn(places.at(index)),
  };
}

/** The plan of a strip for the marks at `places` among a chart's points. */
export function planStrip<M extends KeyedMarker>(
  places: MarkerPlaces<M>,
  points: StripPoints,
  look: MarksLook,
  locale?: string,
): MarkStrip<M> {
  const { flags } = places;
  const { xs, before } = points;
  const { spans, years, written, dayOf, inOrder } = datesOf(places, points, locale);
  const counts = ({ minor }: M) => !minor;
  const told = flags.flatMap((flag) => {
    const markers = flag.markers.filter(counts);
    return markers.length > 0
      ? [{ index: flag.index, markers, moments: flag.moments.filter(counts) }]
      : [];
  });
  const others = (day: number) =>
    flags.find(({ index }) => index === day)?.markers.filter(({ minor }) => minor) ?? [];
  // A day may have several names, but one line.
  const named =
    look === "names" &&
    told.length > 0 &&
    told.reduce((sum, { markers }) => sum + markers.length, 0) <= MOST_NAMED;
  return {
    flags,
    spans,
    notches: layNotches(flags, told, spans, xs),
    told,
    ruled: told.length <= MOST_NAMED ? told : [],
    chips: layMarks(told, xs, flags),
    names: named
      ? layNames(told, xs, written(false), { others, before, spans })
      : [{ tiers: EVERY_WIDTH, rows: 0, names: [] }],
    listed: named
      ? told.flatMap(({ index, markers }) =>
          inOrder(markers).map((marker) => ({ marker, date: written(years)(marker, index) })),
        )
      : undefined,
    dayOf,
    inOrder,
  };
}

/** What finding a day in a strip needs of it. */
export type MarkedDays = Pick<MarkStrip<unknown>, "flags">;

/** All days from the first to the last of a mark's: what it counts lies between them as well. */
export const daysOf = (strip: MarkedDays, mark: readonly number[]): number[] =>
  strip.flags
    .map(({ index }) => index)
    .filter((index) => index >= mark[0]! && index <= mark.at(-1)!);

/** The day of the strip nearest to a place in the plot: between them nothing happened. */
export function nearestDay(
  { flags }: MarkedDays,
  xs: readonly number[],
  at: number,
): number | undefined {
  const far = (day: number) => Math.abs(xs[day]! - at);
  return flags.reduce<number | undefined>(
    (near, { index }) => (near === undefined || far(index) < far(near) ? index : near),
    undefined,
  );
}

/**
 * The day Page Up and Page Down go to from `from` (null where none is read: from the end), the one
 * something happened on before or after it, and `from` itself past the last one; undefined for any
 * other key.
 */
export function walkDays(
  { flags }: MarkedDays,
  key: string,
  from: number | null,
): number | undefined {
  const days = flags.map(({ index }) => index);
  if (days.length === 0) return undefined;
  const at = from ?? Infinity;
  if (key === "PageDown") return days.find((day) => day > at) ?? from ?? days.at(-1);
  if (key === "PageUp") return days.findLast((day) => day < at) ?? from ?? days[0];
  return undefined;
}
