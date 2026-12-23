/**
 * The stretches of time something was unusual in (`TimeSeriesChartGroup`): where they stand among
 * the points, how a plot is spread so that they begin and end where their days do, and how much of a
 * line lies beyond its usual level in one of them.
 *
 * Which points are unusual is the caller's to say; nothing here judges it. Pure and server-safe.
 */

import type { IconSvgElement } from "@/components/icon/icon";
import { dateFormatter } from "@/lib/format";

import { stretchEnd, stretchEnds } from "./markers";
import { type ChartClock, type TimeValue, unitStart } from "./time";
import type { Stretch } from "./usual";

/** A stretch of time in which something was unusual, as a caller names it. */
export type ChartStretch = {
  /** Its first and its last day, both included, in the forms `x` takes. */
  from: TimeValue;
  to: TimeValue;
  /**
   * What happened then, worded for the reader („Bericht im Heft eines Vereins“). Written whole in the
   * list under the charts, never cut. Left out, the list says that nothing is noted: a stretch nobody
   * can explain is a finding too, and is not to be hidden.
   */
  label?: string;
  /** The kind's symbol, on its chip over the plots and in the list; a question mark without it. */
  icon?: IconSvgElement;
  /** Where more about it is: its words in the list are a link there. */
  href?: string;
};

/** Where the points of a plot stand across it, and the times of its two edges. */
export type Frame = { xs: readonly number[]; start: number; end: number };

/** A plot from its first point to its last one, as a time chart is drawn. */
export function pointFrame(times: readonly number[]): Frame {
  const [start, end] = [times[0] ?? 0, times.at(-1) ?? 0];
  return {
    start,
    end,
    xs: times.map((time) => (end > start ? (time - start) / (end - start) : 0.5)),
  };
}

/** A plot of whole weeks (days, months). */
export type WholeFrame = Frame & {
  /** The time each of its points stands for: its first moment, and the first one after it. */
  spans: readonly (readonly [begin: number, end: number])[];
  /** Where a moment stands across it. */
  at: (time: number) => number;
};

/**
 * A plot as wide as the time its points stand for, from the first Monday to the last Sunday, each
 * point in the middle of its own: a stretch then covers its days on the time axis, and the line
 * leaves its usual level inside it. With a week's point on its Monday, every stretch began half a
 * week before the days it names.
 *
 * A week runs from the day its point names, whichever that is: „Woche ab 12. März“ is seven days from
 * that Thursday on, and weeks that a source counts back from today are as true as the calendar's.
 */
export function wholeFrame(times: readonly number[], clock: ChartClock): WholeFrame {
  const { interval, zone } = clock;
  const weekly = interval === "week";
  const unit = weekly ? "day" : interval;
  const endOf =
    weekly && times.length === 1
      ? () => stretchEnd(times[0]!, "day", 7, zone)
      : stretchEnds(times, { ...clock, interval: unit });
  const spans = times.map((time, index) => [unitStart(time, unit, zone), endOf(index)] as const);
  const start = spans[0]?.[0] ?? 0;
  const end = spans.at(-1)?.[1] ?? 0;
  const at = (time: number) => (end > start ? (time - start) / (end - start) : 0.5);
  return { start, end, xs: spans.map(([from, to]) => at((from + to) / 2)), spans, at };
}

/** Whether a plot shows a day of the calendar twice, so that a day in it needs its year. */
export const overAYear = ({ start, end }: Pick<Frame, "start" | "end">) => end - start > YEAR;
const YEAR = 365 * 86_400_000;

/** A stretch's first and last day as `read` reads them, the earlier one first; `NaN` for what is none. */
export function daysOf(
  { from, to }: Pick<ChartStretch, "from" | "to">,
  { read }: Pick<ChartClock, "read">,
): readonly [first: number, last: number] {
  const days = [read(from), read(to)];
  return [Math.min(...days), Math.max(...days)];
}

/** A stretch among the points of a chart. */
export type PlacedStretch = {
  /** Its place in the list. */
  index: number;
  /** Its first and its last point; the first lies after the last where no point stands for its days. */
  from: number;
  to: number;
  /** Its edges across the plot. */
  start: number;
  end: number;
};

/**
 * The stretches that lie in the range of the points at `times`, from left to right, each as wide as
 * the points its days are in. Two that share a point (one ends on the Wednesday of a week, the next
 * begins on its Thursday) meet at the day the second one begins on.
 */
export function placeStretches(
  stretches: readonly Pick<ChartStretch, "from" | "to">[],
  times: readonly number[],
  clock: ChartClock,
): PlacedStretch[] {
  const { spans, start: begin, end, at } = wholeFrame(times, clock);
  const placed = stretches
    .map((stretch, index) => {
      const [from, to] = daysOf(stretch, clock);
      if (!Number.isFinite(from)) return { index, first: Number.NaN, last: Number.NaN };
      // Whole days, also where the points are hours: the last one has 24 of them.
      const first = unitStart(from, "day", clock.zone);
      return { index, first, last: stretchEnd(to, "day", 1, clock.zone) };
    })
    .filter(({ first, last }) => first < end && last > begin)
    .toSorted((a, b) => a.first - b.first || a.index - b.index)
    .map(({ index, first, last }) => {
      const from = spans.findIndex(([, after]) => after > first);
      const to = spans.findLastIndex(([before]) => before < last);
      const [left, right] = from <= to ? [spans[from]![0], spans[to]![1]] : [first, last];
      return { index, from, to, start: at(left), end: at(right), day: at(first) };
    });
  return placed.map(({ day, ...stretch }, order) => {
    const [before, after] = [placed[order - 1], placed[order + 1]];
    const start =
      before && before.to >= stretch.from ? Math.max(stretch.start, day) : stretch.start;
    const end = after && stretch.to >= after.from ? Math.min(stretch.end, after.day) : stretch.end;
    return { ...stretch, start, end: Math.max(start, end) };
  });
}

/** What a point is held against: null where nobody measured, or knows what is usual. */
export type HeldPoint = { value: number | null; usual: number | null; unusual: boolean };

/** How far a point the caller calls unusual lies from its usual; nothing where it is not known. */
export const beyondAt = (point: HeldPoint | undefined): number =>
  point?.unusual && point.value !== null && point.usual !== null ? point.value - point.usual : 0;

/** The runs of unusual points, each on one side of the usual level: what a line is coloured over. */
export function unusualRuns(points: readonly HeldPoint[]): Stretch[] {
  const runs: Stretch[] = [];
  points.forEach((point, index) => {
    const off = beyondAt(point);
    if (off === 0) return;
    const direction = off > 0 ? "more" : "less";
    const last = runs.at(-1);
    if (last?.to === index - 1 && last.direction === direction) last.to = index;
    else runs.push({ from: index, to: index, direction });
  });
  return runs;
}

/**
 * How much a line lies beyond its usual level from one point to another, as a sum of the points that
 * are unusual: null where none is, and undefined where there is nothing to hold against anything.
 */
export function beyondUsual(
  points: readonly HeldPoint[],
  from: number,
  to: number,
): { sum: number } | null | undefined {
  const inside = points.slice(from, to + 1);
  if (!inside.some(({ value, usual }) => value !== null && usual !== null)) return undefined;
  const parts = inside.map(beyondAt).filter((off) => off !== 0);
  return parts.length === 0 ? null : { sum: parts.reduce((sum, off) => sum + off, 0) };
}

const dayFormat = (locale: string, zone?: string, withYear?: boolean) =>
  dateFormatter(locale, {
    day: "numeric",
    month: "short",
    ...(withYear && { year: "numeric" }),
    timeZone: zone,
  });

/** A day in words, „8. Dez.“. */
export const dayText = (at: number, locale: string, zone?: string, withYear?: boolean): string =>
  dayFormat(locale, zone, withYear).format(at);

/**
 * The days of a stretch in words, „4. bis 19. März“, „15. Dez. bis 3. Jan.“: the month once where
 * both share it. Written with the language's own order, and `until` („bis“) for its dash.
 */
export function daysText(
  from: number,
  to: number,
  {
    locale,
    zone,
    until,
    withYear,
  }: { locale: string; zone?: string; until: string; withYear?: boolean },
): string {
  const format = dayFormat(locale, zone, withYear);
  const [first, last] = [new Date(from), new Date(to)];
  const month = dateFormatter(locale, { month: "numeric", year: "numeric", timeZone: zone });
  if (month.format(first) !== month.format(last))
    return `${format.format(first)} ${until} ${format.format(last)}`;
  return format
    .formatRangeToParts(first, last)
    .map(({ type, source, value }) =>
      type === "literal" && source === "shared"
        ? value.replace(/\s*[-–—]\s*/, ` ${until} `)
        : value,
    )
    .join("");
}
