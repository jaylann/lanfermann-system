/**
 * Where the points of a time chart stand across its plot: from the first to the last, or each in the
 * middle of the time it stands for.
 *
 * Pure and server-safe.
 */

import { stretchEnds } from "./markers";
import { type ChartClock, pointLabel, unitStart } from "./time";

/** Where the points of a plot stand across it, as shares, and the times of its two edges. */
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
 * point in the middle of its own: a stretch of days then covers them on the time axis, and a line
 * leaves its usual level inside it. With a week's point on its Monday, every stretch began half a
 * week before the days it names. A week runs from the day its point names, whichever that is.
 */
export function wholeFrame(times: readonly number[], clock: ChartClock): WholeFrame {
  const endOf = stretchEnds(times, clock);
  const spans = times.map(
    (time, index) => [unitStart(time, clock.interval, clock.zone), endOf(index)] as const,
  );
  const start = spans[0]?.[0] ?? 0;
  const end = spans.at(-1)?.[1] ?? 0;
  const at = (time: number) => (end > start ? (time - start) / (end - start) : 0.5);
  return { start, end, xs: spans.map(([from, to]) => at((from + to) / 2)), spans, at };
}

/** Whether a plot shows a day of the calendar twice, so that a day in it needs its year. */
export const overAYear = ({ start, end }: Pick<Frame, "start" | "end">) => end - start > YEAR;
const YEAR = 365 * 86_400_000;

/**
 * Weeks as they are named beside stretches, each by the day it begins on: „Woche ab 9. März“. A
 * stretch is made of days, and a week written as its Monday alone would read as one of them.
 */
export function weekHeads(
  times: readonly number[],
  clock: ChartClock,
  { locale, weekFrom }: { locale: string; weekFrom: (day: string) => string },
): string[] {
  const withYear = overAYear(wholeFrame(times, clock));
  return times.map((time) =>
    weekFrom(pointLabel(time, "week", { locale, withYear, zone: clock.zone })),
  );
}
