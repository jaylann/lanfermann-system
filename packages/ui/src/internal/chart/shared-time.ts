/**
 * The moments of several time charts on one clock (`TimeSeriesChartGroup`): which of them are one
 * stop of the pointer, and which row each chart has there.
 *
 * Sources write a day differently: as its date, as a time on it, as midnight in Greenwich. On a
 * clock of days or coarser, charts therefore share a stop where their moments lie in one day, month
 * or year, and weeks where they begin within three days of each other. Two moments of one chart
 * never share one: a week or a month that holds two of them is read day by day, and such a day
 * moment by moment. Hours are read by the moment throughout.
 *
 * Pure and server-safe.
 */

import { toTime } from "@/lib/format";

import {
  type ChartClock,
  chartClock,
  inferInterval,
  pointTimes,
  type TimeInterval,
  type TimeValue,
  unitStart,
  usualGap,
} from "./time";

const DAY = 86_400_000;

/** From the closest points to the furthest apart. */
const INTERVALS: readonly TimeInterval[] = ["hour", "day", "week", "month", "year"];

/** A chart's points as `pointTimes` gives them. */
type Points = ReturnType<typeof pointTimes>;

export type SharedTime = {
  clock: ChartClock;
  /** The stops, oldest first. */
  times: readonly number[];
  /** Each stop as the first chart that has it names it. */
  given: readonly TimeValue[];
  /** For each stop the place of a chart's row in its data, or undefined where it has none. */
  rowsAt: (points: Points) => (number | undefined)[];
  /** The stop a moment belongs to. */
  indexOf: (value: TimeValue) => number | undefined;
};

type Stop = { time: number; index: number };

/** The stops of `charts`, each given as the moments of its rows, in their order on the page. */
export function shareTime(
  charts: readonly (readonly TimeValue[])[],
  { interval, zone }: { interval?: TimeInterval; zone?: string } = {},
): SharedTime {
  // The chart whose points stand closest reads the moments of all: a day one of them lacks, or two
  // ways to write the same one, says nothing about how far apart the points are.
  let clock: ChartClock | undefined;
  let closest = 0;
  charts.forEach((values, chart) => {
    if (values.length < 2) return;
    const own = chartClock(values, { interval, zone });
    if (clock && INTERVALS.indexOf(clock.interval) <= INTERVALS.indexOf(own.interval)) return;
    clock = own;
    closest = chart;
  });
  const shared = clock ?? chartClock(charts.flat(), { interval, zone });
  const read = charts.map((values) => pointTimes(values, shared, zone));

  const dayOf = (time: number) => unitStart(time, "day", shared.zone);
  const weeks = shared.interval === "week";
  // Weeks are counted from the day those of the closest chart begin on.
  const begins = weeks ? dayOf(read[closest]?.[0]?.time ?? 0) : 0;
  const stretchOf = (time: number) =>
    weeks
      ? Math.floor(((dayOf(time) - begins) / DAY + 3) / 7)
      : unitStart(time, shared.interval, shared.zone);

  /** A chart's points, each with the names of the stops it may share, the widest first. */
  const named = (points: Points) => {
    // A month among weeks stands on its 1st, not on a week that begins in the month before.
    const coarser =
      weeks && INTERVALS.indexOf(inferInterval(timesOf(points))) > INTERVALS.indexOf("week");
    let again = 0;
    return {
      coarser,
      points: points.map(({ index, time }, place) => {
        again = time === points[place - 1]?.time ? again + 1 : 0;
        const names = [`moment ${time} ${again}`];
        if (shared.interval !== "hour") names.unshift(`day ${dayOf(time)}`);
        if (!["hour", "day"].includes(shared.interval) && !coarser)
          names.unshift(`stretch ${stretchOf(time)}`);
        return { index, time, names };
      }),
    };
  };
  const all = read.map(named);

  // The names one chart would use twice.
  const crowded = new Set<string>();
  for (const { points } of all) {
    const seen = new Set<string>();
    for (const name of points.flatMap((point) => point.names)) {
      if (seen.has(name)) crowded.add(name);
      seen.add(name);
    }
  }
  const nameOf = (names: readonly string[]) => names.find((name) => !crowded.has(name))!;

  // A stop stands where the closest chart has it, and else where the first that has it does. The
  // months come after the weeks, whose stop they share where one begins on their very day.
  const stops = new Map<string, Stop>();
  const order = [all[closest], ...all.filter((chart) => !chart.coarser), ...all];
  for (const { time, names } of order.flatMap((chart) => chart?.points ?? [])) {
    const name = nameOf(names);
    if (stops.has(name)) continue;
    const stop = { time, index: 0 };
    stops.set(name, stop);
    const day = `day ${dayOf(time)}`;
    if (weeks && !stops.has(day)) stops.set(day, stop);
  }
  const sorted = [...new Set(stops.values())].sort((a, b) => a.time - b.time);
  sorted.forEach((stop, index) => (stop.index = index));

  const times = sorted.map((stop) => stop.time);
  const rowsAt = (points: Points) => {
    const rows = new Array<number | undefined>(times.length).fill(undefined);
    for (const { index, names } of named(points).points) {
      const stop = stops.get(nameOf(names));
      if (stop) rows[stop.index] = index;
    }
    return rows;
  };
  const given: TimeValue[] = [];
  charts.forEach((values, chart) =>
    rowsAt(read[chart]!).forEach((row, index) => {
      if (row !== undefined) given[index] ??= values[row]!;
    }),
  );

  const indexOf = (value: TimeValue) => {
    const time = shared.read(value);
    if (!Number.isFinite(time)) return undefined;
    const exact = times.indexOf(time);
    if (exact !== -1) return exact;
    return (stops.get(`day ${dayOf(time)}`) ?? stops.get(`stretch ${stretchOf(time)}`))?.index;
  };

  return { clock: shared, times, given, rowsAt, indexOf };
}

const timesOf = (points: Points) => points.map((point) => point.time);

/** Whether points stand clearly further apart than `gap`: a longer month is no missing one. */
const wider = (apart: number, gap: number | undefined) => gap !== undefined && apart > 1.5 * gap;

/**
 * The stops at which a chart misses a value, a gap in its line. That it has no row at a stop is not
 * enough, since a chart of weeks has none on six days of seven: the rows before and after it have to
 * stand further apart than the chart's rows usually do.
 */
export function missingAt(
  rows: readonly (number | undefined)[],
  times: readonly number[],
): ReadonlySet<number> {
  const held = rows.flatMap((row, index) => (row === undefined ? [] : [index]));
  const usual = usualGap(held.map((index) => times[index]!));
  const missing = new Set<number>();
  held.forEach((index, place) => {
    const next = held[place + 1];
    if (next === undefined || !wider(times[next]! - times[index]!, usual)) return;
    for (let between = index + 1; between < next; between++) missing.add(between);
  });
  return missing;
}

/**
 * Whether a chart's own points stand further apart than those of its group: weeks among days. A
 * single point stands for the time up to the group's last moment.
 */
export const furtherApart = (own: readonly number[], times: readonly number[]): boolean =>
  wider(usualGap(own) ?? (times.at(-1) ?? 0) - (own[0] ?? 0), usualGap(times));

/** Whether two lists name the same moments one by one, in new objects or not. */
export function sameMoments(a: readonly TimeValue[] | undefined, b: readonly TimeValue[]): boolean {
  if (a === b) return true;
  return (
    a?.length === b.length &&
    a.every((moment, index) => {
      const other = b[index]!;
      return (
        moment === other ||
        (moment instanceof Date && other instanceof Date && toTime(moment) === toTime(other))
      );
    })
  );
}
