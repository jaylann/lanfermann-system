/**
 * Where the markers of a time chart stand: which point each belongs to, which ones share a flag,
 * and which points a span lies over.
 *
 * A marker belongs to the point whose stretch holds it: on a chart of days, everything that
 * happened on the 14th is the 14th's, whatever the hour; on a chart of months, the whole month's.
 * The chart's interval decides the stretch, on the calendar of the chart's clock (`ChartClock`),
 * as its axis and its labels do: a stretch starts where the unit that holds the point starts (the
 * 1st of its month, its midnight), and lasts as many units as the points usually stand apart (three
 * months for quarters, six hours for points six hours apart). A moment in a stretch no point stands
 * for (a day missing from the data) belongs to the nearest point. Before the first point's stretch
 * or after the last one's, a marker is not drawn; a span is cut to the points it reaches.
 *
 * Pure and server-safe.
 */

import type { IconSvgElement } from "@/components/icon/icon";
import { momentIn, momentOfWallTime, wallTimeOf } from "@/internal/wall-time";

import { nearest } from "./scale";
import { type SeriesColor, type SeriesPaint, seriesPaint } from "./series-color";
import {
  type ChartClock,
  floorTo,
  stepOn,
  type TimeInterval,
  type TimeValue,
  unitStart,
} from "./time";

/** A moment or a span marked on a time chart: a release, a press article, a campaign. */
export type ChartMarker = {
  /** When it happened, or when the span began: a `Date`, an ISO string or milliseconds. */
  at: TimeValue;
  /**
   * Where it lasted (a campaign, an outage): when it ended, in the same forms as `at`. The
   * point that holds this moment is the span's last.
   */
  until?: TimeValue;
  /** What happened, worded for the reader: „Version 2.3 im App Store“. */
  label: string;
  /**
   * What kind of thing it is, in a word: „Release“, „Start“. The readout writes it after the
   * label, quieter; the table and the keys say it before („Release: Version 2.3“).
   */
  kind?: string;
  /**
   * The symbol of its kind, from `@hugeicons/core-free-icons`, on its mark over the plot and in the
   * readout: give each kind one, and the chart is read without pointing at it. A flag without it.
   */
  icon?: IconSvgElement;
  /** One of the series colours, or `muted`, for its symbol, its lines and its ground. */
  tone?: SeriesColor;
  /** Drawn flat and fainter: a marker kept for the record that explains nothing (yet). */
  quiet?: boolean;
  /**
   * Whether a span has a flag where it begins: every one does unless this is `false`. Then it is
   * its ground alone, for a stretch that is only set off (the period a page is about) and whose
   * first day is no event. So no word for events stands over it: the readout and the keys name it by
   * itself, after what happened on the day, and the table with what else is to be said of each point
   * („Weitere Angaben“). Its `href` is reached with Enter and in the table. Leave `quiet` off it: a
   * quiet ground is made to be found by its flag, and is hardly seen without one. Two such spans
   * that meet are one ground to the eye, unless one is `quiet` or has a `tone`. A moment always has
   * its flag.
   */
  flag?: boolean;
  /** Where more about it is: its flag is a link there. */
  href?: string;
  /**
   * Whether it counts for less than others: it then has a notch on its day instead of a chip and a
   * line, and is read the same way. Once any marker says so, `true` or `false`, the marks stand in
   * the strip that `marks` describes, so say it of each: give `false` to those that explain the
   * figures, and `true` to what is there for the record.
   */
  minor?: boolean;
  /**
   * Its name in a word or three, written beside its chip where names are written out
   * (`marks="names"`): „Wochenmagazin“ for „Wochenmagazin: Das leiseste Museum der Stadt“. The
   * `label` where there is none. The readout, the lists and the table always say the whole `label`.
   */
  short?: string;
  /**
   * What it did, in a figure with its sign: „+620 €“, „−3 Plätze“. It stands in its chip or
   * beside its name, and after its label. A masked chart shows glyphs in its place.
   */
  value?: string;
  /** Whether that is good or bad. Its sign has to say it as well: colour alone never does. */
  valueTone?: "success" | "danger";
};

/** The flag of a point: the markers on it, and the spans that start there and have a flag. */
export type MarkerFlag<M> = {
  /** The point it stands on. */
  index: number;
  /** Its markers, in the caller's order: more than one is a group with a count. */
  markers: readonly M[];
  /** Those of them that are moments, not spans: they draw the hairline. */
  moments: readonly M[];
};

/** A span over the points from `from` to `to`, both included. */
export type MarkerSpan<M> = {
  from: number;
  to: number;
  marker: M;
  /** It began before the first point's stretch, or goes on after the last one's. */
  startsBefore: boolean;
  endsAfter: boolean;
};

export type MarkerPlaces<M> = {
  /** One flag per point that has any, from left to right. */
  flags: readonly MarkerFlag<M>[];
  spans: readonly MarkerSpan<M>[];
  /**
   * The markers of a point: the ones on it and every span over it, in the caller's order, but the
   * spans without a flag last: what happened that day comes first.
   */
  at: (index: number) => readonly M[];
};

/**
 * The first moment after the stretch a point at `time` stands for: `count` units of `interval`
 * on from the start of the one that holds it. From the start, so a month never runs over into
 * the next (31 January and one month is not 3 March).
 *
 * An hour is an hour, also the one that comes twice as the clocks go back. Several of them reach
 * to that hour on the clock where it is later: points at 0, 6, 12 and 18 o'clock are seven hours
 * apart that night.
 */
export function stretchEnd(time: number, interval: TimeInterval, count = 1, zone?: string): number {
  const wall = new Date(wallTimeOf(time, zone));
  floorTo(wall, interval);
  for (let step = 0; step < count; step++) stepOn(wall, interval);
  const end = momentOfWallTime(wall.getTime(), zone);
  if (interval !== "hour") return end;
  const hours = unitStart(time, interval, zone) + count * UNIT.hour;
  return count === 1 ? hours : Math.max(hours, end);
}

/** About how long each unit is, to count the units between two points. */
const UNIT: Record<TimeInterval, number> = {
  hour: 3_600_000,
  day: 86_400_000,
  week: 7 * 86_400_000,
  month: 30.44 * 86_400_000,
  year: 365.25 * 86_400_000,
};

/** How many units of `interval` the points usually stand apart (the middle gap), at least one. */
function unitsApart(times: readonly number[], interval: TimeInterval): number {
  if (times.length < 2) return 1;
  const gaps = times
    .slice(1)
    .map((time, index) => time - times[index]!)
    .sort((a, b) => a - b);
  return Math.max(1, Math.round(gaps[gaps.length >> 1]! / UNIT[interval]));
}

/** Says where the stretch of each of the points at `times` ends, by its index (`stretchEnd`). */
export function stretchEnds(
  times: readonly number[],
  { interval, zone }: ChartClock,
): (index: number) => number {
  const count = unitsApart(times, interval);
  return (index) => {
    const end = stretchEnd(times[index]!, interval, count, zone);
    // Points six hours apart by the moment, not by the clock, change hours as the clocks go back:
    // the next one begins before its hour on the clock comes round.
    const next = interval === "hour" && count > 1 ? times[index + 1] : undefined;
    return next === undefined ? end : Math.min(end, unitStart(next, interval, zone));
  };
}

/** The range some points stand for (at least one), and which of them a moment inside it belongs to. */
export function pointsOver(
  times: readonly number[],
  clock: ChartClock,
): { begin: number; end: number; pointOf: (time: number) => number } {
  const starts = times.map((time) => unitStart(time, clock.interval, clock.zone));
  const endOf = stretchEnds(times, clock);
  return {
    begin: starts[0]!,
    end: endOf(times.length - 1),
    pointOf: (time) => {
      const near = nearest(starts, time);
      // The point whose stretch holds it, which may lie further than the next one (a day's
      // point holds its evening); else, in a stretch no point stands for, the nearest one.
      const before = starts[near]! <= time ? near : near - 1;
      return before >= 0 && time < endOf(before) ? before : near;
    },
  };
}

const NONE: readonly never[] = [];

/**
 * A marker in words, for the table and what the keys say: „Release: Version 2.3 im App Store“, and
 * what it did after it: „(+620 €)“.
 */
export const spokenOf = ({ kind, label, value }: ChartMarker): string =>
  `${kind === undefined ? "" : `${kind}: `}${label}${value === undefined ? "" : ` (${value})`}`;

/**
 * Whether a marker has a flag: every one but a span that goes without. One whose end cannot be read
 * is a moment, and has one.
 */
export const hasFlag = ({ until, flag }: ChartMarker) =>
  flag !== false || until === undefined || !Number.isFinite(momentIn(until));

/** The periods without a flag among some markers: they are only set off, and nothing that happened. */
export const periodsIn = <M extends ChartMarker>(markers: readonly M[]): M[] =>
  markers.filter((marker) => !hasFlag(marker));

/** Whether a chart has any such period, for the column its table has for them. */
export const hasPeriods = ({ spans }: Pick<MarkerPlaces<ChartMarker>, "spans">): boolean =>
  spans.some(({ marker }) => !hasFlag(marker));

/**
 * What the keys say of the markers of a point: what happened after its `heading` („Ereignisse: …“),
 * and the periods without a flag by themselves, in a part of their own.
 */
export function sayMarked(markers: readonly ChartMarker[], heading: string): string[] {
  const listed = (these: readonly ChartMarker[]) => these.map(spokenOf).join(", ");
  const [happened, periods] = [markers.filter(hasFlag), periodsIn(markers)];
  return [
    ...(happened.length > 0 ? [`${heading}: ${listed(happened)}`] : []),
    ...(periods.length > 0 ? [listed(periods)] : []),
  ];
}

/**
 * Where the markers stand among the points at `times` (sorted, oldest first), each of which
 * stands for one unit of the chart's `clock`, which reads the markers as it read the points.
 */
export function placeMarkers<M extends ChartMarker>(
  markers: readonly M[],
  times: readonly number[],
  clock: ChartClock,
): MarkerPlaces<M> {
  const { read } = clock;
  if (times.length === 0 || markers.length === 0) {
    return { flags: [], spans: [], at: () => NONE };
  }
  const { begin, end, pointOf } = pointsOver(times, clock);

  const spans: MarkerSpan<M>[] = [];
  const flags = new Map<number, { markers: M[]; moments: M[] }>();
  const byPoint: M[][] = times.map(() => []);
  for (const marker of [...markers.filter(hasFlag), ...periodsIn(markers)]) {
    const at = read(marker.at);
    if (!Number.isFinite(at)) continue;
    const until = marker.until === undefined ? Number.NaN : read(marker.until);
    let from: number;
    let to: number;
    if (Number.isFinite(until)) {
      const start = Math.min(at, until);
      const stop = Math.max(at, until);
      if (stop < begin || start >= end) continue;
      from = pointOf(Math.max(start, begin));
      to = pointOf(Math.min(stop, end - 1));
      spans.push({ from, to, marker, startsBefore: start < begin, endsAfter: stop >= end });
    } else {
      if (at < begin || at >= end) continue;
      from = to = pointOf(at);
    }
    for (let index = from; index <= to; index++) byPoint[index]!.push(marker);
    if (!hasFlag(marker)) continue;
    const flag = flags.get(from) ?? { markers: [], moments: [] };
    flag.markers.push(marker);
    if (!Number.isFinite(until)) flag.moments.push(marker);
    flags.set(from, flag);
  }

  return {
    flags: [...flags].sort(([a], [b]) => a - b).map(([index, flag]) => ({ index, ...flag })),
    spans,
    at: (index) => byPoint[index] ?? NONE,
  };
}

/** A marker's colour: its tone's, or the muted text colour; and the colour of a count on it. */
export function markerPaint(tone: SeriesColor | undefined): SeriesPaint {
  return tone === undefined
    ? { fill: "var(--lf-text-muted)", on: "var(--lf-ground)" }
    : seriesPaint(tone);
}

/**
 * How a flag of several markers is drawn: quiet only where all of them are, and in a tone only
 * where they share it.
 */
export function flagLook(markers: readonly ChartMarker[]): {
  tone: SeriesColor | undefined;
  quiet: boolean;
} {
  const tone = markers[0]?.tone;
  return {
    tone: markers.every((marker) => marker.tone === tone) ? tone : undefined,
    quiet: markers.length > 0 && markers.every((marker) => marker.quiet === true),
  };
}
