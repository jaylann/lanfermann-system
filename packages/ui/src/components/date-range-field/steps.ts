/**
 * Where the step arrows of a `DateRangeField` take its range: the span of the same length right
 * before or after it, held inside `min` and `max`. Pure data and functions, server-safe.
 */
import type { DateRange } from "@/components/calendar/calendar";
import { parseIsoDate, splitIsoMoment, toIsoDate } from "@/internal/iso-date";
import {
  fromMonthNumber,
  monthNumber,
  monthOf,
  monthsAsDays,
  monthsOf,
} from "@/internal/iso-month";

/** Back (`-1`) or on (`1`). */
export type StepDirection = -1 | 1;

/**
 * The span of `first` to `last` (whole numbers: days, months) moved by its own length, held
 * within `lowest` and `highest`: a step that would cross one stops at it and keeps the length
 * where they leave room for it. `undefined` where the span already stands at the limit.
 */
function shiftWithin(
  start: number,
  end: number,
  direction: StepDirection,
  lowest = -Infinity,
  highest = Infinity,
): [number, number] | undefined {
  // A range given from outside may run backwards: it is stepped as the span it covers.
  const [first, last] = start <= end ? [start, end] : [end, start];
  const length = last - first + 1;
  let from = first + direction * length;
  let to = last + direction * length;
  if (to > highest) [from, to] = [highest - length + 1, highest];
  if (from < lowest) [from, to] = [lowest, Math.min(lowest + length - 1, highest)];
  // Held at a limit, a step may not reach past where the span already stands.
  return (from - first) * direction > 0 ? [from, to] : undefined;
}

/** A day as one number that counts on through the years, so days are counted on the calendar. */
const dayNumber = (date: Date) =>
  Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;

/** The ISO date a `dayNumber` stands for (the local constructor carries a day past the month). */
const fromDayNumber = (count: number) => toIsoDate(new Date(1970, 0, 1 + count));

/** A limit's `dayNumber`, if it is a date. */
const dayLimit = (iso: string | undefined) => {
  const date = iso === undefined ? undefined : parseIsoDate(iso);
  return date && dayNumber(date);
};

/**
 * The days before or after a range of days, as many as it has: 1 to 7 November steps back to 25
 * to 31 October. The times of day a range with `time` carries stay at both ends. `undefined`
 * where there is nothing to step from, or the range already stands at `min` or `max`.
 */
export function stepDays(
  range: DateRange,
  direction: StepDirection,
  min?: string,
  max?: string,
): DateRange | undefined {
  const from = splitIsoMoment(range.from);
  const to = splitIsoMoment(range.to);
  const first = from && parseIsoDate(from.date);
  const last = to && parseIsoDate(to.date);
  if (!first || !last) return undefined;
  const span = shiftWithin(
    dayNumber(first),
    dayNumber(last),
    direction,
    dayLimit(min),
    dayLimit(max),
  );
  if (!span) return undefined;
  const at = (day: number, time: string) => fromDayNumber(day) + (time ? `T${time}` : "");
  return { from: at(span[0], from.time), to: at(span[1], to.time) };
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
  const lowest = min ? monthOf(min) : undefined;
  const highest = max ? monthOf(max) : undefined;
  const span = shiftWithin(
    monthNumber(months.from),
    monthNumber(months.to),
    direction,
    lowest && monthNumber(lowest),
    highest && monthNumber(highest),
  );
  return span && monthsAsDays(fromMonthNumber(span[0]), fromMonthNumber(span[1]));
}
