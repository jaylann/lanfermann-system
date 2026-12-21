/**
 * The days of a `DatabaseView`'s calendar, without React: which days a month, a week or a day
 * shows, the period before and after, and what a record's date value says. A day is an ISO date
 * (`"2026-12-21"`), a moment a day with a wall-clock time (`"2026-12-21T09:30"`), neither with a
 * zone: the day math runs in UTC, so no clock change moves a day. Pure, and tested on its own
 * (`calendar-time.test.ts`).
 */
import type { DatabaseCalendarSpan, DatabaseItem, DatabaseValue } from "../types";

const DAY_MS = 86_400_000;
const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;

const pad = (part: number, length = 2): string => String(part).padStart(length, "0");

/** A day as midnight in UTC, in milliseconds; `NaN` for what is no day. */
function utcOf(day: string): number {
  const match = ISO_DAY.exec(day);
  if (!match) return Number.NaN;
  const [year, month, date] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const at = new Date(Date.UTC(year, month - 1, date));
  // `Date` rolls 31 February over into March: only a round trip proves the day exists.
  return at.getUTCFullYear() === year && at.getUTCMonth() === month - 1 && at.getUTCDate() === date
    ? at.getTime()
    : Number.NaN;
}

function dayOfUtc(ms: number): string {
  const at = new Date(ms);
  return `${pad(at.getUTCFullYear(), 4)}-${pad(at.getUTCMonth() + 1)}-${pad(at.getUTCDate())}`;
}

/** Whether a string is a day that exists. */
export function isDay(day: string | null | undefined): day is string {
  return typeof day === "string" && !Number.isNaN(utcOf(day));
}

/** The day `days` after `day` (before it, for a negative number). */
export function addDays(day: string, days: number): string {
  return dayOfUtc(utcOf(day) + days * DAY_MS);
}

/** How many days `to` lies after `from`. */
export function daysBetween(from: string, to: string): number {
  return Math.round((utcOf(to) - utcOf(from)) / DAY_MS);
}

/** A day's place in its week, Monday first: 0 for Monday, 6 for Sunday. */
export function weekdayOf(day: string): number {
  return (new Date(utcOf(day)).getUTCDay() + 6) % 7;
}

/** The Monday of a day's week. */
export function startOfWeek(day: string): string {
  return addDays(day, -weekdayOf(day));
}

/** The seven days of a day's week, Monday first. */
export function weekOf(day: string): string[] {
  const monday = startOfWeek(day);
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
}

/** The first day of a day's month. */
export function startOfMonth(day: string): string {
  return `${day.slice(0, 8)}01`;
}

/** Whether two days lie in the same month of the same year. */
export function sameMonth(a: string, b: string): boolean {
  return a.slice(0, 7) === b.slice(0, 7);
}

/**
 * A month as its weeks of days, Monday first: every week that holds a day of the month, so five
 * for most months, four for a February that starts on a Monday, six where the month starts late
 * in a week. The first and the last week reach into the neighbouring months.
 */
export function monthWeeks(day: string): string[][] {
  const weeks: string[][] = [];
  for (let monday = startOfWeek(startOfMonth(day)); ; monday = addDays(monday, 7)) {
    const week = weekOf(monday);
    if (!week.some((one) => sameMonth(one, day))) break;
    weeks.push(week);
  }
  return weeks;
}

/** The number of a day's week as ISO 8601 counts it: the week of the year's first Thursday is 1. */
export function isoWeek(day: string): number {
  const thursday = utcOf(addDays(startOfWeek(day), 3));
  const january = Date.UTC(new Date(thursday).getUTCFullYear(), 0, 1);
  return Math.floor((thursday - january) / (7 * DAY_MS)) + 1;
}

/** The day a month earlier or later, on the same day of the month or the month's last. */
function addMonths(day: string, months: number): string {
  const at = new Date(utcOf(day));
  const first = new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth() + months, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(at.getUTCDate(), last));
  return dayOfUtc(first.getTime());
}

/** The day a calendar shows after a step to the period before (`-1`) or after (`1`). */
export function stepPeriod(span: DatabaseCalendarSpan, day: string, by: -1 | 1): string {
  switch (span) {
    case "month":
      return addMonths(day, by);
    case "week":
      return addDays(day, by * 7);
    case "day":
      return addDays(day, by);
    default: {
      const never: never = span;
      return never;
    }
  }
}

/**
 * The first of the seven days a week's grid draws. A week need not start on a Monday: two
 * fingers move it day by day, and `first` is where they left it. It holds for as long as `day`
 * is among its seven; a day outside them (or no `first`) is shown in its own week, from Monday.
 */
export function weekFrom(day: string, first?: string | null): string {
  if (isDay(first)) {
    const into = daysBetween(first, day);
    if (into >= 0 && into < 7) return first;
  }
  return startOfWeek(day);
}

/**
 * The Monday a month's rows start on where nothing has scrolled them: the first week of `day`'s
 * month, as a month's page opens. Where the box holds fewer rows than reach `day` (`weeks` of
 * them are in sight), `day`'s own week is the last row, so the day is always in sight.
 */
export function monthTop(day: string, weeks: number): string {
  const top = startOfWeek(startOfMonth(day));
  const row = Math.floor(daysBetween(top, day) / 7);
  const rows = Math.max(1, Math.floor(weeks));
  return row < rows ? top : addDays(top, (row - rows + 1) * 7);
}

/**
 * The Monday of the first of the `weeks` rows a month has in sight. A month is a run of weeks
 * that scrolls week by week, and `first` is where the scroll left it: it holds for as long as
 * it is a Monday and `day` is in one of its rows; else the rows start as `monthTop` says.
 */
export function monthFrom(day: string, weeks: number, first?: string | null): string {
  if (isDay(first) && weekdayOf(first) === 0) {
    const into = daysBetween(first, day);
    if (into >= 0 && into < Math.max(1, Math.floor(weeks)) * 7) return first;
  }
  return monthTop(day, weeks);
}

/**
 * The month that fills most of `weeks` rows from the Monday `first`, as `"2026-12"`: the one a
 * scrolled month is named after. Of two that fill as much, the earlier.
 */
export function monthInSight(first: string, weeks: number): string {
  const days = new Map<string, number>();
  for (let index = 0; index < Math.max(1, Math.floor(weeks)) * 7; index += 1) {
    const month = addDays(first, index).slice(0, 7);
    days.set(month, (days.get(month) ?? 0) + 1);
  }
  let most = first.slice(0, 7);
  for (const [month, count] of days) {
    if (count > (days.get(most) ?? 0)) most = month;
  }
  return most;
}

/**
 * The days a calendar draws, first and last. A week is the seven days from `first` (`weekFrom`;
 * from Monday where none is given). A month is `weeks` rows from `first` (`monthFrom`); where
 * `weeks` is not given, the month's own weeks with the days they reach into.
 */
export function daysInSight(
  span: DatabaseCalendarSpan,
  day: string,
  first?: string | null,
  weeks?: number,
): { from: string; to: string } {
  switch (span) {
    case "month": {
      if (weeks !== undefined) {
        const from = monthFrom(day, weeks, first);
        return { from, to: addDays(from, Math.max(1, Math.floor(weeks)) * 7 - 1) };
      }
      const own = monthWeeks(day);
      return { from: own[0]?.[0] ?? day, to: own.at(-1)?.[6] ?? day };
    }
    case "week": {
      const from = weekFrom(day, first);
      return { from, to: addDays(from, 6) };
    }
    case "day":
      return { from: day, to: day };
    default: {
      const never: never = span;
      return never;
    }
  }
}

/**
 * Whether a day is among those a calendar draws: `today` in sight needs no way back to it. For
 * a month whose rows in sight are not told (`weeks`), a day of the shown day's month.
 */
export function inSight(
  span: DatabaseCalendarSpan,
  shown: string,
  day: string,
  first?: string | null,
  weeks?: number,
): boolean {
  if (span === "month" && weeks === undefined) return sameMonth(shown, day);
  const { from, to } = daysInSight(span, shown, first, weeks);
  return day >= from && day <= to;
}

/** What a record's date value says: its day, and its time of day where it has one. */
export type CalendarMoment = { day: string; time: string | null };

/** A date value read: `"2026-12-21"` or `"2026-12-21T09:30"`; `null` for anything else. */
export function momentOf(value: DatabaseValue | undefined): CalendarMoment | null {
  if (typeof value !== "string") return null;
  const [day = "", time, ...more] = value.split("T");
  if (!isDay(day) || more.length > 0) return null;
  if (time === undefined) return { day, time: null };
  return ISO_TIME.test(time) ? { day, time } : null;
}

/** A time of day as minutes since midnight. */
export function minutesOf(time: string): number {
  const match = ISO_TIME.exec(time);
  return match ? Number(match[1]) * 60 + Number(match[2]) : 0;
}

/** Minutes since midnight as a time of day, kept within the day. */
export function timeOfMinutes(minutes: number): string {
  const within = Math.min(24 * 60 - 1, Math.max(0, Math.round(minutes)));
  return `${pad(Math.floor(within / 60))}:${pad(within % 60)}`;
}

/** A date value from a day and, where there is one, a time. */
export function valueOf(day: string, time: string | null): string {
  return time === null ? day : `${day}T${time}`;
}

/**
 * A record's date value moved to another day: its time of day stays, so an entry carried across
 * a month keeps its hour. A value that was no date becomes the day alone.
 */
export function onDay(value: DatabaseValue | undefined, day: string): string {
  return valueOf(day, momentOf(value)?.time ?? null);
}

/** An entry of a calendar: a record with its date read. */
export type CalendarEntry = { item: DatabaseItem; day: string; time: string | null };

/**
 * The records by the day their date falls on, and those without one. Within a day the entries
 * without a time come first, as a day's own, in the view's order; then those with one, by their
 * time, and at the same time in the view's order.
 */
export function entriesByDay(
  items: readonly DatabaseItem[],
  property: string,
): { byDay: Map<string, CalendarEntry[]>; undated: DatabaseItem[] } {
  const byDay = new Map<string, CalendarEntry[]>();
  const undated: DatabaseItem[] = [];
  for (const item of items) {
    const moment = momentOf(item.values[property]);
    if (!moment) {
      undated.push(item);
      continue;
    }
    const day = byDay.get(moment.day);
    const entry = { item, ...moment };
    if (day) day.push(entry);
    else byDay.set(moment.day, [entry]);
  }
  for (const day of byDay.values()) {
    // Stable: equal times keep the order the view gave them.
    day.sort((a, b) => {
      if (a.time === null || b.time === null)
        return a.time === b.time ? 0 : a.time === null ? -1 : 1;
      return minutesOf(a.time) - minutesOf(b.time);
    });
  }
  return { byDay, undated };
}
