/**
 * Where the markers of a time chart stand: which point each belongs to, which ones share a flag,
 * and which points a span lies over.
 *
 * A marker belongs to the point whose stretch holds it: on a chart of days, everything that
 * happened on the 14th is the 14th's, whatever the hour; on a chart of months, the whole month's.
 * The chart's interval decides the stretch, on the calendar in local time, as its axis and its
 * labels do: a stretch starts where the unit that holds the point starts (the 1st of its month,
 * its midnight), and lasts as many units as the points usually stand apart (three months for
 * quarters, six hours for points six hours apart). A moment in a stretch no point stands for (a
 * day missing from the data) belongs to the nearest point. Before the first point's stretch or
 * after the last one's, a marker is not drawn; a span is cut to the points it reaches.
 *
 * Pure and server-safe.
 */

import type { MarkInk } from "./forced-colors";
import { nearest } from "./scale";
import { type SeriesColor, type SeriesPaint, seriesPaint } from "./series-color";
import { stepOn, type TimeInterval, type TimeValue, toTime } from "./time";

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
  /** One of the series colours, or `muted`. Without it the marker is in the muted text colour. */
  tone?: SeriesColor;
  /** Drawn fainter: a marker kept for the record that explains nothing (yet). */
  quiet?: boolean;
  /** Where more about it is: its flag is a link there. */
  href?: string;
};

/** The flag of a point: the markers on it, and the spans that start there. */
export type MarkerFlag<M> = {
  /** The point it stands on. */
  index: number;
  /** Its markers, in the caller's order: more than one is a group with a count. */
  markers: readonly M[];
  /** Those of them that are moments, not spans: they draw the hairline. */
  moments: readonly M[];
};

/** A span over the points from `from` to `to`, both included. */
export type MarkerSpan<M> = { from: number; to: number; marker: M };

export type MarkerPlaces<M> = {
  /** One flag per point that has any, from left to right. */
  flags: readonly MarkerFlag<M>[];
  spans: readonly MarkerSpan<M>[];
  /** The markers of a point: the ones on it and every span over it, in the caller's order. */
  at: (index: number) => readonly M[];
};

/** Where the unit of `interval` that holds `time` starts: its hour, its day, its month's 1st. */
export function unitStart(time: number, interval: TimeInterval): number {
  const date = new Date(time);
  if (interval === "hour") date.setMinutes(0, 0, 0);
  else date.setHours(0, 0, 0, 0);
  if (interval === "month" || interval === "year") date.setDate(1);
  if (interval === "year") date.setMonth(0);
  // A day that starts at 01:00, as one whose summer time begins at midnight: still its start.
  return date.getTime();
}

/**
 * The first moment after the stretch a point at `time` stands for: `count` units of `interval`
 * on from the start of the one that holds it. From the start, so a month never runs over into
 * the next (31 January and one month is not 3 March).
 */
export function stretchEnd(time: number, interval: TimeInterval, count = 1): number {
  const date = new Date(unitStart(time, interval));
  for (let step = 0; step < count; step++) {
    stepOn(date, interval);
    if (interval !== "hour") date.setHours(0, 0, 0, 0);
  }
  return date.getTime();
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
export function unitsApart(times: readonly number[], interval: TimeInterval): number {
  if (times.length < 2) return 1;
  const gaps = times
    .slice(1)
    .map((time, index) => time - times[index]!)
    .sort((a, b) => a - b);
  return Math.max(1, Math.round(gaps[gaps.length >> 1]! / UNIT[interval]));
}

const NONE: readonly never[] = [];

/**
 * Where the markers stand among the points at `times` (sorted, oldest first), each of which
 * stands for one `interval`.
 */
export function placeMarkers<M extends ChartMarker>(
  markers: readonly M[],
  times: readonly number[],
  interval: TimeInterval,
): MarkerPlaces<M> {
  const first = times[0];
  const last = times.at(-1);
  if (first === undefined || last === undefined || markers.length === 0) {
    return { flags: [], spans: [], at: () => NONE };
  }
  const count = unitsApart(times, interval);
  const starts = times.map((time) => unitStart(time, interval));
  const begin = starts[0]!;
  const end = stretchEnd(last, interval, count);

  /** The point a moment inside the range belongs to. */
  const pointOf = (time: number) => {
    const near = nearest(starts, time);
    // The point whose stretch holds it, which may lie further than the next one (a day's
    // point holds its evening); else, in a stretch no point stands for, the nearest one.
    const before = starts[near]! <= time ? near : near - 1;
    return before >= 0 && time < stretchEnd(times[before]!, interval, count) ? before : near;
  };

  const spans: MarkerSpan<M>[] = [];
  const flags = new Map<number, { markers: M[]; moments: M[] }>();
  const byPoint: M[][] = times.map(() => []);
  for (const marker of markers) {
    const at = toTime(marker.at);
    if (!Number.isFinite(at)) continue;
    const until = marker.until === undefined ? Number.NaN : toTime(marker.until);
    let from: number;
    let to: number;
    if (Number.isFinite(until)) {
      const start = Math.min(at, until);
      const stop = Math.max(at, until);
      if (stop < begin || start >= end) continue;
      from = pointOf(Math.max(start, begin));
      to = pointOf(Math.min(stop, end - 1));
      spans.push({ from, to, marker });
    } else {
      if (at < begin || at >= end) continue;
      from = to = pointOf(at);
    }
    const flag = flags.get(from) ?? { markers: [], moments: [] };
    flag.markers.push(marker);
    if (!Number.isFinite(until)) flag.moments.push(marker);
    flags.set(from, flag);
    for (let index = from; index <= to; index++) byPoint[index]!.push(marker);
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
 * What a marker's flag or disc becomes in forced colours, and how it is drawn: `quiet` is
 * hollow, the others filled. One of the muted ink is the text colour; a toned one keeps its own.
 */
export function markerInk({ tone, quiet }: { tone?: SeriesColor; quiet?: boolean }): MarkInk {
  if (quiet) return "quiet";
  return tone === undefined ? "text" : "kept";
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
