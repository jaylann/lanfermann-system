/**
 * Where the step arrows of a `DateRangeField` take its range: the span of the same length right
 * before or after it, held inside `min` and `max`. Pure data and functions, server-safe.
 */
import type { DateRange } from "@/components/calendar/calendar";
import { parseIsoDate, toIsoDate } from "@/internal/iso-date";
import {
  fromMonthNumber,
  monthNumber,
  monthOf,
  monthsAsDays,
  monthsOf,
} from "@/internal/iso-month";

/** Back (`-1`) or on (`1`). */
export type StepDirection = -1 | 1;

/** A day moved by a number of days, counted on the calendar (a change to summer time moves nothing). */
function shiftDay(iso: string, days: number): string {
  const date = parseIsoDate(iso);
  if (!date) return "";
  return toIsoDate(new Date(date.getFullYear(), date.getMonth(), date.getDate() + days));
}

/** How many days lie between two ISO dates, the first one counted and the last not. */
function daysBetween(from: string, to: string): number {
  const a = parseIsoDate(from);
  const b = parseIsoDate(to);
  if (!a || !b) return 0;
  // Noon on both days: an hour gained or lost to summer time does not tip the count.
  const noon = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  return Math.round((noon(b) - noon(a)) / 86_400_000);
}

/** A range's day and its time of day apart: `2026-11-14T09:00` is the day and `T09:00`. */
const split = (iso: string) => [iso.slice(0, 10), iso.slice(10)] as const;

/**
 * The days before or after a range of days, as many as it has: 1 to 7 November steps back to 25
 * to 31 October. The times of day a range with `time` carries stay at both ends. A step that
 * would cross `min` or `max` stops at it and keeps the length where the limits leave room for
 * it. `undefined` where there is nothing to step from, or the range already stands at the limit.
 */
export function stepDays(
  range: DateRange,
  direction: StepDirection,
  min?: string,
  max?: string,
): DateRange | undefined {
  const [fromDay, fromTime] = split(range.from);
  const [toDay, toTime] = split(range.to);
  if (!parseIsoDate(fromDay) || !parseIsoDate(toDay)) return undefined;
  const length = daysBetween(fromDay, toDay) + 1;
  let from = shiftDay(fromDay, direction * length);
  let to = shiftDay(toDay, direction * length);
  if (max && to > max) {
    to = max;
    from = shiftDay(max, 1 - length);
  }
  if (min && from < min) {
    from = min;
    to = shiftDay(min, length - 1);
    if (max && to > max) to = max;
  }
  // Held at a limit, a step may not reach past where the range already stands.
  if (direction < 0 ? from >= fromDay : from <= fromDay) return undefined;
  return { from: from + fromTime, to: to + toTime };
}

/**
 * The months before or after a range of whole months, as many as it has: November steps back to
 * October, September to November to June to August. A month `min` or `max` cuts still counts,
 * as it does in the field's grid; a step that would take a month wholly outside them stops at
 * the last month inside. `undefined` where there is nothing to step from, or no month is left.
 */
export function stepMonths(
  range: DateRange,
  direction: StepDirection,
  min?: string,
  max?: string,
): DateRange | undefined {
  const months = monthsOf(range);
  if (!months) return undefined;
  const first = monthNumber(months.from);
  const last = monthNumber(months.to);
  const length = last - first + 1;
  let from = first + direction * length;
  let to = last + direction * length;
  const lowest = min ? monthOf(min) : undefined;
  const highest = max ? monthOf(max) : undefined;
  // A month after the one `max` lies in is wholly outside it; the one it cuts is not.
  if (highest && to > monthNumber(highest)) {
    to = monthNumber(highest);
    from = to - length + 1;
  }
  if (lowest && from < monthNumber(lowest)) {
    from = monthNumber(lowest);
    to = from + length - 1;
    if (highest && to > monthNumber(highest)) to = monthNumber(highest);
  }
  if (direction < 0 ? from >= first : from <= first) return undefined;
  return monthsAsDays(fromMonthNumber(from), fromMonthNumber(to));
}
