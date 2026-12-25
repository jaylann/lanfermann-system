/**
 * The days of a `RateChart` in words: from when to when a stretch lasted, and which first days are
 * written under the plot. Pure and server-safe.
 */

import { clearOf } from "@/internal/chart/clear-ticks";
import {
  type ChartClock,
  crossesYear,
  pointLabel,
  tickLabel,
  type TimeTick,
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
 * Which first days are written under the plot from which width on, where they have the room
 * (`roomFrom`): 0 at every width, 1 on a phone, 2 on a narrow card, 3 on a wide one. The stretches of
 * `first` come first, in their order: what happened in one, or the day beside it would be read as its
 * chip's. The rest stand at an even step.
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

/** The widths of a plot from which on more of its first days are written, in rem. */
export const DATE_WIDTHS = [0, 19, 22, 26, 30, 36, 40, 44, 48, 56, 64, 80] as const;
export type DateWidth = (typeof DATE_WIDTHS)[number];

/** The least width at which the days of each of `dateLevels` are written. */
const LEVELS_FROM = [0, 19, 22, 36] as const;
/** From here on a day that has no room is left out by itself. */
const WIDE = 48;
/** The narrowest plot there is, in px: that of a box of 280px on a card. */
const NARROWEST = 220;

/** A first day under the plot. */
export type RateDay = {
  /** The middle of its stretch, 0 to 1. */
  x: number;
  text: string;
  /** From which width of the plot on it is written, in rem. */
  from: DateWidth;
};

/**
 * From which width on each day is written, so that no two meet: a level waits until its days have room.
 * It does not wait for a single one, as beside a stretch that has only begun: that one waits alone, the
 * one of the finer level, else one that is not among `first`, else the later. Two show at every width,
 * whatever their levels. Undefined for a day that has room at no width.
 */
function roomFrom(
  days: readonly Pick<RateDay, "x" | "text">[],
  levels: readonly number[],
  first: readonly number[],
): (DateWidth | undefined)[] {
  const from = days.map((): DateWidth | undefined => undefined);
  const order = [...new Set([...first, ...days.keys()])].sort((a, b) => levels[a]! - levels[b]!);
  const labels = {
    at: (index: number) => days[index]!.x,
    write: ({ time: index }: TimeTick) => days[index]!.text,
    centred: true,
  };
  const tick = (index: number): TimeTick => ({ time: index, level: 0, unit: "day", turn: false });
  for (const width of DATE_WIDTHS) {
    const px = Math.max(NARROWEST, width * 16);
    const apart = (a: number, b: number) =>
      clearOf([tick(Math.min(a, b)), tick(Math.max(a, b))], labels, px) !== undefined;
    for (const level of [3, 2, 1, 0]) {
      if (LEVELS_FROM[level]! > width) continue;
      const kept = order.filter((index) => from[index] !== undefined);
      const wanted = order.filter((index) => levels[index]! <= level && from[index] === undefined);
      const left = wanted.filter((index) => {
        const clear = kept.every((other) => apart(index, other));
        if (clear) kept.push(index);
        return !clear;
      });
      if (left.length > 1 && level > 0 && width < WIDE) continue;
      if (kept.length === 1) kept.push(...order.filter((one) => apart(one, kept[0]!)).slice(0, 1));
      for (const index of kept) from[index] ??= width;
      break;
    }
  }
  return from;
}

/** The first day of each stretch, for up to `NAMED` of them: those that have room under the plot. */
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
  const turned = turns.flatMap((turn, index) => (turn ? [index] : []));
  // A new year before what happened, or the days on both sides of it would read as one year's.
  const named = interval === "hour" ? [...first, ...turned] : [...turned, ...first];
  const levels = dateLevels(stretches.length, named);
  const days = stretches.map(({ index, start, x }) => {
    const turn = turns[index]!;
    // One that begins within its month begins on a day.
    const whole = interval !== "week" && start === unitStart(start, interval, zone);
    const unit = whole ? interval : "day";
    return {
      x,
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
  const widths = roomFrom(days, levels, named);
  return days.flatMap((day, index) => {
    const from = widths[index];
    return from === undefined ? [] : [{ ...day, from }];
  });
}
