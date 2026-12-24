/**
 * The days of a `RateChart` in words: from when to when a stretch lasted, and which first days are
 * written under the plot. Pure and server-safe.
 */

import {
  type ChartClock,
  crossesYear,
  pointLabel,
  tickLabel,
  unitStart,
} from "@/internal/chart/time";
import { dateFormatter } from "@/lib/format";

import type { Course, Read } from "./rate-reading";

/** Up to this many stretches each are named by their first day; more have a time axis. */
export const NAMED = 14;

/**
 * A stretch as its days: „8. Juni – 5. Juli“, or by its unit where that says it: „Juni“. Hours are
 * written to where they end: „08:00 – 12:00“.
 */
export function periodOf(
  { start, last, end }: Pick<Read, "start" | "last" | "end">,
  { interval, zone }: ChartClock,
  { locale, withYear }: { locale: string; withYear: boolean },
): string {
  if (last === null) return pointLabel(start, interval, { locale, withYear, zone });
  return dateFormatter(locale, {
    day: "numeric",
    month: "short",
    ...(withYear && { year: "numeric" }),
    ...(interval === "hour" && { hour: "2-digit", minute: "2-digit" }),
    timeZone: zone,
  }).formatRange(start, interval === "hour" ? end : last);
}

/**
 * Which first days are written under the plot from which width on: 0 at every width, 1 on a phone,
 * 2 on a narrow card, 3 where there is room for all. The stretches of `first` come first, in their
 * order: what happened in one, or the day beside it would be read as its chip's. The rest stand at
 * an even step.
 */
export function dateLevels(count: number, first: readonly number[] = []): number[] {
  const all = Array.from({ length: count }, (_, index) => index);
  // At most seven on a narrow card, four or five of those on a phone and three on the smallest.
  const medium = Math.ceil(count / 7);
  const phone = Math.ceil(count / 4 / medium) * medium;
  const levels = all.map(() => 3);
  const fill = (level: number, apart: number, step: number) => {
    for (const index of [...first, ...all.filter((one) => one % step === 0)])
      if (all.every((other) => levels[other]! > level || Math.abs(other - index) >= apart))
        levels[index] = Math.min(levels[index]!, level);
  };
  fill(0, count > 4 ? Math.ceil(count / 3.4) : 1, phone);
  fill(1, Math.ceil(count / 4.5), phone);
  fill(2, medium, medium);
  return levels;
}

/** A first day under the plot. */
export type RateDay = {
  /** The middle of its stretch, 0 to 1. */
  x: number;
  text: string;
  /** From which width on it is written (`dateLevels`). */
  level: number;
};

/** The first day of each stretch, for up to `NAMED` of them. */
export function daysUnder(
  { stretches, clock: { interval, zone } }: Course,
  first: readonly number[],
  locale: string,
): RateDay[] {
  const turns = stretches.map(({ index, start }) => {
    const before = stretches[index - 1];
    if (interval !== "hour") return before !== undefined && crossesYear(before.start, start, zone);
    // Among hours it is the day that turns.
    const day = unitStart(start, "day", zone);
    return start === day || (before !== undefined && before.start < day);
  });
  const levels = dateLevels(stretches.length, [
    ...first,
    ...turns.flatMap((turn, index) => (turn ? [index] : [])),
  ]);
  return stretches.map(({ index, start, x }) => {
    const turn = turns[index]!;
    // One that begins within its month begins on a day.
    const whole = interval !== "week" && start === unitStart(start, interval, zone);
    const unit = whole ? interval : "day";
    return {
      x,
      level: levels[index]!,
      text:
        turn && unit === "day"
          ? // „5. Jan. 26“: a stretch begins on no New Year's Day, so the day stays.
            dateFormatter(locale, {
              day: "numeric",
              month: "short",
              year: "2-digit",
              timeZone: zone,
            }).format(start)
          : tickLabel({ time: start, level: 0, unit, turn }, locale, zone),
    };
  });
}
