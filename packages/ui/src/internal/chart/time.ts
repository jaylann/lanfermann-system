/**
 * The time side of a chart: which moments mark its axis and how they are written.
 *
 * A chart places its points and writes them by a `ChartClock`: days by the calendar, hours by
 * the moment. Every function here takes the zone its times are in (`ChartClock.zone`); without
 * one it is the runtime's.
 *
 * The marks sit on the calendar (whole hours, the 1st, 5th, 10th … of a month, quarters, years),
 * never every n milliseconds, so a change to summer time or a short February does not shift
 * them. The candidates form one chain, each set inside the one before it (every
 * quarter is a month, every month's 1st is a day of the 1st and 15th, …), so an axis can drop
 * the finer marks where it is narrow and keep the coarser ones in place: each mark carries the
 * coarsest set it belongs to, and CSS hides the finer ones by the chart's width.
 *
 * Pure and server-safe.
 */

import { calendarTimeOf, momentIn, momentOfWallTime, wallTimeOf } from "@/internal/wall-time";
import { dateFormatter as format, type TimeValue } from "@/lib/format";

import { clearOf, showing, SHOWN_FROM, type Step, type TickLabels } from "./clear-ticks";

// A moment as charts take it: the system's, so a chart and a `RelativeTime` read the same values.
export { type TimeValue, toTime } from "@/lib/format";

/** How far apart the points of a series are: what a single point stands for. */
export type TimeInterval = "hour" | "day" | "week" | "month" | "year";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** How far apart points at `times` (sorted) usually stand: the middle distance. */
export function usualGap(times: readonly number[]): number | undefined {
  const gaps = times
    .slice(1)
    .map((time, index) => time - times[index]!)
    .sort((a, b) => a - b);
  return gaps[gaps.length >> 1];
}

/** What one point stands for, read from how far apart the points usually are. */
export function inferInterval(times: readonly number[]): TimeInterval {
  const typical = usualGap(times);
  if (typical === undefined) return "day";
  // Each bound lies just under the next unit, so two points never share one label: points six
  // hours apart are read by the hour (not four to a day), a fortnight apart by their date (not
  // two to a month), a quarter apart by their month (not four to a year).
  if (typical <= 18 * HOUR) return "hour";
  if (typical <= 1.5 * DAY) return "day";
  if (typical <= 27 * DAY) return "week";
  if (typical <= 300 * DAY) return "month";
  return "year";
}

/** How a chart reads its moments: what turns a value into its place in time, and how it is written. */
export type ChartClock = {
  /** What one point stands for. */
  interval: TimeInterval;
  /** The zone the times are written in; undefined is the runtime's. */
  zone: string | undefined;
  /** A value (a point's, a marker's) as a time of this chart, `NaN` for what is none. */
  read: (value: TimeValue) => number;
};

/**
 * The clock of a chart whose points stand at `values`, in the zone the reader reads
 * (`useZone`).
 *
 * Points a day or more apart are days of the calendar. They stand at their wall time, which has no
 * change of the clocks: `"2026-10-25"` stands a day from the 24th and the 26th, on a server in UTC
 * and in a browser in Berlin, and a moment at its date and time of day in the zone. Points closer
 * than that are moments: they stand as far apart as they are, all 25 hours of a day the clocks go
 * back on, and are only written in the zone.
 */
export function chartClock(
  values: readonly TimeValue[],
  { interval: named, zone }: { interval?: TimeInterval; zone?: string } = {},
): ChartClock {
  // How far apart they are is the same in every zone, so the days are not looked up in one.
  const moments = values
    .map((value) => momentIn(value, "UTC"))
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  const apart = inferInterval(moments);
  const interval = named ?? apart;
  // Hours named days (`interval="day"` over hourly points) are still moments: at their wall time
  // the hour that comes twice would hold two points in one place.
  if (interval === "hour" || apart === "hour") {
    return { interval, zone, read: (value) => momentIn(value, zone) };
  }
  return { interval, zone: "UTC", read: (value) => calendarTimeOf(value, zone) };
}

/**
 * The points at `values` in the order they happened, each with its place in the list and its time
 * on `clock`, the one the chart made of them in `zone`; what is no moment is left out.
 *
 * On a chart of days a moment stands at its wall time, and the hour that comes twice as the clocks
 * go back would put two moments in one place, or the later one first. The later one stands just
 * after the earlier instead, so every moment has a time of its own.
 */
export function pointTimes(
  values: readonly TimeValue[],
  clock: ChartClock,
  zone?: string,
): { index: number; time: number }[] {
  const points = values
    .map((value, index) => ({ index, time: clock.read(value), moment: momentIn(value, zone) }))
    .filter((point) => Number.isFinite(point.time))
    .sort((a, b) => a.moment - b.moment);
  let last: { time: number; moment: number } | undefined;
  return points.map(({ index, time, moment }) => {
    const earliest = last ? last.time + (moment > last.moment ? 1 : 0) : time;
    last = { time: Math.max(time, earliest), moment };
    return { index, time: last.time };
  });
}

/** Whether two times lie in different years, so their labels need one. */
export function crossesYear(start: number, end: number, zone?: string): boolean {
  const year = (time: number) => new Date(wallTimeOf(time, zone)).getUTCFullYear();
  return year(start) !== year(end);
}

/** A moment on the axis, with its date and time of day in the axis' zone. */
type Mark = {
  time: number;
  /** Its wall time: read with the UTC methods. */
  wall: Date;
  /**
   * Whether it is the first moment of its day. Not "00:00": where summer time begins at midnight
   * (Cairo, Beirut, Santiago, Havana), that day starts at 01:00.
   */
  dawn: boolean;
};

type Level = {
  /** The finest kind of moment in the set. */
  unit: "hour" | "day" | "month" | "year";
  /** Whether a moment belongs to the set. */
  holds(mark: Mark): boolean;
  /** About how long from one moment of the set to the next, to skip sets far too fine. */
  typical: number;
};

const firstOfMonth = ({ wall, dawn }: Mark) => dawn && wall.getUTCDate() === 1;
const newYear = (mark: Mark) => firstOfMonth(mark) && mark.wall.getUTCMonth() === 0;

const DAYS_BY_FIVE = new Set([1, 5, 10, 15, 20, 25]);

/** The chain, finest first. Each set holds every moment of the sets after it. */
const LEVELS: Level[] = [
  ...[1, 3, 6, 12].map((hours): Level => ({
    unit: "hour",
    holds: ({ wall }) =>
      wall.getUTCMinutes() === 0 && wall.getUTCSeconds() === 0 && wall.getUTCHours() % hours === 0,
    typical: hours * HOUR,
  })),
  { unit: "day", holds: ({ dawn }) => dawn, typical: DAY },
  {
    unit: "day",
    holds: ({ wall, dawn }) => dawn && DAYS_BY_FIVE.has(wall.getUTCDate()),
    typical: 5 * DAY,
  },
  {
    unit: "day",
    holds: ({ wall, dawn }) => dawn && (wall.getUTCDate() === 1 || wall.getUTCDate() === 15),
    typical: 15 * DAY,
  },
  ...[1, 3, 6].map((months): Level => ({
    unit: "month",
    holds: (mark) => firstOfMonth(mark) && mark.wall.getUTCMonth() % months === 0,
    typical: months * 30.4 * DAY,
  })),
  ...[1, 5, 10, 50].map((years): Level => ({
    unit: "year",
    holds: (mark) => newYear(mark) && mark.wall.getUTCFullYear() % years === 0,
    typical: years * 365 * DAY,
  })),
];

const FINEST: Record<TimeInterval, number> = {
  hour: 0,
  day: 4,
  week: 4,
  month: 7,
  year: 10,
};

/** Moves a wall time on by one `unit` on the calendar (a week is seven days). */
export function stepOn(wall: Date, unit: TimeInterval): void {
  switch (unit) {
    case "hour":
      wall.setUTCHours(wall.getUTCHours() + 1);
      return;
    case "day":
      wall.setUTCDate(wall.getUTCDate() + 1);
      return;
    case "week":
      wall.setUTCDate(wall.getUTCDate() + 7);
      return;
    case "month":
      wall.setUTCMonth(wall.getUTCMonth() + 1);
      return;
    case "year":
      wall.setUTCFullYear(wall.getUTCFullYear() + 1);
      return;
  }
}

/** Moves a wall time back to where its `unit` starts: its hour, its day (of a week too), its 1st. */
export function floorTo(wall: Date, unit: TimeInterval): void {
  if (unit === "hour") wall.setUTCMinutes(0, 0, 0);
  else wall.setUTCHours(0, 0, 0, 0);
  if (unit === "month" || unit === "year") wall.setUTCDate(1);
  if (unit === "year") wall.setUTCMonth(0);
}

/** Where the unit of `interval` that holds `time` starts: its hour, its day, its month's 1st. */
export function unitStart(time: number, interval: TimeInterval, zone?: string): number {
  const wall = new Date(wallTimeOf(time, zone));
  const into = wall.getTime();
  floorTo(wall, interval);
  // Back by as much as it is into its hour, not to that hour on the clock, which may come twice.
  if (interval === "hour") return time - (into - wall.getTime());
  // A day that starts at 01:00, as one whose summer time begins at midnight: still its start.
  return momentOfWallTime(wall.getTime(), zone);
}

/** Every moment of the finest set a level needs, from `start` to `end`. */
function walk(unit: Level["unit"], start: number, end: number, zone: string | undefined): Mark[] {
  const next = new Date(wallTimeOf(start, zone));
  floorTo(next, unit);
  const marks: Mark[] = [];
  for (;;) {
    const time = momentOfWallTime(next.getTime(), zone);
    if (time > end) return marks;
    // An hour the clocks skip is the moment of the one after it, which is not marked twice.
    if (time >= start && time !== marks.at(-1)?.time) {
      const wall = new Date(wallTimeOf(time, zone));
      marks.push({ time, wall, dawn: unitStart(time, "day", zone) === time });
    }
    stepOn(next, unit);
  }
}

export type TimeTick = {
  time: number;
  /**
   * How much room it needs to show: 0 shows at every width, 1 from a medium chart up, 2 only on
   * a wide one and 3 on a very wide one (`SHOWN_FROM` in `clear-ticks.ts`). The coarser marks keep
   * their place as the finer ones go.
   */
  level: 0 | 1 | 2 | 3;
  /** The wider ones of these steps at which it makes room for the others, where there are any. */
  skips?: (1 | 2 | 3)[];
  /** The kind of moment it marks, for its label. */
  unit: Level["unit"];
  /** Whether it is the first of the next coarser unit (a new day, month or year). */
  turn: boolean;
};

export type TimeTickOptions = {
  /** What one point stands for; marks never come finer than that. */
  interval?: TimeInterval;
  /** At most how many marks at each width: wide, medium, narrow. */
  counts?: [number, number, number];
  /** The zone `start` and `end` are in. */
  zone?: string;
  /**
   * The labels under a plot from `start` to `end`: their language, and whether each stands centred on
   * its day (`TimeLabels`). Given, no two of them meet at any width.
   */
  labels?: { locale: Intl.LocalesArgument; centred?: boolean };
};

/**
 * The marks of a time axis from `start` to `end`. The set is chosen for a wide chart, and each
 * mark says from which width it shows (`level`).
 */
export function timeTicks(
  start: number,
  end: number,
  { interval = "day", counts = [8, 5, 3], zone, labels }: TimeTickOptions = {},
): TimeTick[] {
  if (!(end > start)) return [];
  const span = end - start;
  const from = FINEST[interval];

  // Every set that could be wanted, the finest first; not the ones that would be thousands of marks.
  const walked = new Map<Level["unit"], Mark[]>();
  const sets = LEVELS.slice(from).flatMap((level) => {
    if (span / level.typical > 400) return [];
    const marks = walked.get(level.unit) ?? walk(level.unit, start, end, zone);
    walked.set(level.unit, marks);
    return [{ level, marks: marks.filter((mark) => level.holds(mark)) }];
  });
  const tickOf = (mark: Mark, unit: Level["unit"]): TimeTick => ({
    time: mark.time,
    level: 0,
    unit,
    turn: unit === "hour" ? mark.dawn : unit === "year" ? false : newYear(mark),
  });
  const written: TickLabels | undefined = labels && {
    at: (time) => (time - start) / span,
    write: (tick) => tickLabel(tick, labels.locale, zone),
    centred: labels.centred ?? false,
  };

  /** The marks by their time, and the steps of width each shows at; the widest names the unit of all. */
  const shown = new Map<number, { mark: Mark; steps: Step[] }>();
  let unit: Level["unit"] | undefined;
  let wanted = sets;
  for (const [step, count] of [
    [3, counts[0]],
    [2, counts[0]],
    [1, counts[1]],
    [0, counts[2]],
  ] as const) {
    const clear = (set: MarkSet) => {
      if (!written) return set;
      const own = set.marks.map((mark) => ({ ...tickOf(mark, unit ?? set.level.unit), mark }));
      const kept = clearOf(own, written, SHOWN_FROM[step]);
      return kept && { ...set, marks: kept.map(({ mark }) => mark) };
    };
    const chosen = chooseSet(wanted, count, clear);
    if (!chosen) return [];
    unit ??= chosen.level.unit;
    // A narrower chart is never marked by finer days than a wider one.
    wanted = wanted.slice(wanted.findIndex((set) => set.level === chosen.level));
    for (const mark of chosen.marks)
      shown.set(mark.time, { mark, steps: [step, ...(shown.get(mark.time)?.steps ?? [])] });
  }
  return [...shown.values()]
    .sort((a, b) => a.mark.time - b.mark.time)
    .map(({ mark, steps }) => showing(tickOf(mark, unit!), steps));
}

type MarkSet = { level: Level; marks: Mark[] };

/**
 * The finest set of at most `count` marks whose labels are `clear`, of those with two or more: one
 * alone says no scale. Where only the room rules a finer one out, and this one has not half its marks,
 * it is every second or third of the finer one. And so where none has two that are clear (a month has
 * too many by its 5th, 10th, 15th … and one by its 15th).
 */
function chooseSet(
  sets: readonly MarkSet[],
  count: number,
  clear: (set: MarkSet) => MarkSet | undefined,
): MarkSet | undefined {
  const roundest = sets.findLast(({ marks }) => marks.length > 0);
  if (!roundest) return sets.at(-1);
  const [round] = roundest.marks as [Mark];
  const firstClear = (some: Iterable<MarkSet>, least: number) => {
    for (const set of some) {
      const kept = set.marks.length >= least && set.marks.length <= count ? clear(set) : undefined;
      if (kept && kept.marks.length >= least) return kept;
    }
    return undefined;
  };
  const several = sets.filter(({ marks }) => marks.length >= 2);
  const finest = several.find(({ marks }) => marks.length <= count);
  const fit = firstClear(several, 2);
  const size = fit?.marks.length ?? 1;
  if (finest && size * 2 < finest.marks.length) {
    const thinner = firstClear(everyNth(finest, round), size + 1);
    if (thinner) return thinner;
  }
  if (fit) return fit;
  for (const finer of several.toReversed()) {
    const some = firstClear([...everyNth(finer, round), ...withoutAnEnd(finer)], 2);
    if (some) return some;
  }
  return { ...roundest, marks: [round] };
}

/** Whether some of a set's marks still say each new year: its mark is the one that names the year. */
const saysYears = ({ level, marks }: MarkSet, some: readonly Mark[]) =>
  level.unit === "year" || marks.every((mark) => !newYear(mark) || some.includes(mark));

/**
 * Every second, third … of a set's marks: from the first or with `round` among them, whichever are more,
 * then the others. Not every third of six hours, which would be another hour each day.
 */
function* everyNth(set: MarkSet, round: Mark): Generator<MarkSet> {
  const { level, marks } = set;
  const place = marks.findIndex(({ time }) => time === round.time);
  for (let nth = 2; nth < marks.length; nth++) {
    const step = nth * level.typical;
    if (level.unit === "hour" && DAY % step !== 0 && step % DAY !== 0) continue;
    const some = [place % nth, 0]
      .map((first) => marks.filter((_, index) => index % nth === first))
      .sort((a, b) => b.length - a.length);
    for (const one of some) if (saysYears(set, one)) yield { level, marks: one };
  }
}

/** A set without its last mark, or without its first. */
const withoutAnEnd = (set: MarkSet): MarkSet[] =>
  [set.marks.slice(0, -1), set.marks.slice(1)]
    .filter((some) => saysYears(set, some))
    .map((marks) => ({ ...set, marks }));

/**
 * The label of an axis mark, short: „14:00“, „12. Nov.“, „Nov.“, „2026“. Where a mark turns
 * into the next coarser unit it names that instead: midnight is its day, January its year.
 */
export function tickLabel(
  tick: TimeTick,
  locale: Intl.LocalesArgument = "de-DE",
  zone?: string,
): string {
  const written = (parts: Intl.DateTimeFormatOptions) =>
    format(locale, { ...parts, timeZone: zone }).format(tick.time);
  if (tick.unit === "hour") {
    return tick.turn
      ? written({ day: "numeric", month: "short" })
      : written({ hour: "2-digit", minute: "2-digit" });
  }
  if (tick.turn || tick.unit === "year") return written({ year: "numeric" });
  return tick.unit === "day"
    ? written({ day: "numeric", month: "short" })
    : written({ month: "short" });
}

/**
 * A point's moment written out for a readout or a table: „Mi., 12. Nov.“ for a day, „November
 * 2026“ for a month. `withYear` adds the year to days and hours, for a series that crosses one.
 */
export function pointLabel(
  time: number,
  interval: TimeInterval,
  {
    locale = "de-DE",
    withYear = false,
    zone,
  }: { locale?: Intl.LocalesArgument; withYear?: boolean; zone?: string } = {},
): string {
  const written = (parts: Intl.DateTimeFormatOptions) =>
    format(locale, { ...parts, timeZone: zone }).format(time);
  const day: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
  };
  switch (interval) {
    case "hour":
      return written({ weekday: "short", ...day, hour: "2-digit", minute: "2-digit" });
    case "day":
      return written({ weekday: "short", ...day });
    case "week":
      return written(day);
    case "month":
      return written({ month: "long", year: "numeric" });
    case "year":
      return written({ year: "numeric" });
  }
}

/**
 * A point's moment as short as it can be written beside a mark on the axis, where its place says the
 * rest: „30. Nov.“ for a day or a week, „Nov.“ for a month, „14:00“ within one day and else „30. Nov.,
 * 14:00“ for an hour. `withYear` is for a list, which has no axis.
 */
export function shortLabel(
  time: number,
  interval: TimeInterval,
  {
    locale = "de-DE",
    withDay = true,
    withYear = false,
    zone,
  }: { locale?: Intl.LocalesArgument; withDay?: boolean; withYear?: boolean; zone?: string } = {},
): string {
  const written = (parts: Intl.DateTimeFormatOptions) =>
    format(locale, { ...parts, timeZone: zone }).format(time);
  const year = withYear ? ({ year: "numeric" } as const) : {};
  const day = { day: "numeric", month: "short", ...year } as const;
  if (interval === "year") return written({ year: "numeric" });
  if (interval === "month") return written({ month: "short", ...year });
  if (interval !== "hour") return written(day);
  const hour = { hour: "2-digit", minute: "2-digit" } as const;
  return written(withDay ? { ...day, ...hour } : hour);
}

/**
 * From when to when something lasted, as `shortLabel` writes a moment: „5. Okt. – 1. Nov.“, „5.–9. Okt.“,
 * „14:00–16:00 Uhr“, and with its day „5. Okt., 14:00–16:00 Uhr“. It breaks after the dash only.
 */
export function spanLabel(
  from: number,
  to: number,
  interval: "day" | "hour",
  {
    locale = "de-DE",
    withDay = true,
    withYear = false,
    zone,
  }: { locale?: Intl.LocalesArgument; withDay?: boolean; withYear?: boolean; zone?: string } = {},
): string {
  const parts: Intl.DateTimeFormatOptions = {
    ...(interval === "hour" ? { hour: "2-digit", minute: "2-digit" } : {}),
    ...(interval === "day" || withDay ? { day: "numeric", month: "short" } : {}),
    ...(withYear ? { year: "numeric" } : {}),
  };
  return format(locale, { ...parts, timeZone: zone })
    .formatRange(from, to)
    .replace(/\s/g, "\u00a0")
    .replace("–\u00a0", "– ");
}
