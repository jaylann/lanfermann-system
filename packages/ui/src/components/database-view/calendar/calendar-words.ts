/**
 * How a `DatabaseView`'s calendar writes its days: a period's title, a weekday's name, a day in
 * full for assistive tech, a time of day. Days are written in UTC, as they are counted
 * (`calendar-time.ts`), so the same day reads the same wherever this runs. No hooks.
 */
import { dateFormatter } from "@/lib/format";

import type { DatabaseCalendarSpan } from "../types";
import { daysInSight, isoWeek, weekdayOf } from "./calendar-time";

const formatter = (tag: string, options: Intl.DateTimeFormatOptions) =>
  dateFormatter(tag, { ...options, timeZone: "UTC" });

const dateOf = (day: string): Date => new Date(`${day}T00:00:00Z`);

/** A weekday's short name over its column: „Mo“, „Mon“. */
export function weekdayName(day: string, tag: string): string {
  // German's short weekday ends in a full stop („Mo.“): over a column the letters are enough.
  return formatter(tag, { weekday: "short" }).format(dateOf(day)).replace(/\.$/, "");
}

/** A day's number in its month: „21“. */
export function dayNumber(day: string): string {
  return String(Number(day.slice(8, 10)));
}

/**
 * The short name of a day's month, „Jan.“: written beside a month's first day in a run of
 * weeks, where one month goes over into the next.
 */
export function monthName(day: string, tag: string): string {
  return formatter(tag, { month: "short" }).format(dateOf(day));
}

/** A day in full, as it is read out: „Montag, 21. Dezember 2026“. */
export function fullDay(day: string, tag: string): string {
  return formatter(tag, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(
    dateOf(day),
  );
}

/** A day without its year, for a list's head: „Montag, 21. Dezember“. */
export function longDay(day: string, tag: string): string {
  return formatter(tag, { weekday: "long", day: "numeric", month: "long" }).format(dateOf(day));
}

/** A day in short, over the menu of a place on it: „Mo., 21. Dez.“. */
export function shortDay(day: string, tag: string): string {
  return formatter(tag, { weekday: "short", day: "numeric", month: "short" }).format(dateOf(day));
}

/** A time of day as the language writes it: „09:30“, „9:30 AM“. */
export function clockTime(time: string, tag: string): string {
  return formatter(tag, { hour: "2-digit", minute: "2-digit" }).format(
    new Date(`1970-01-01T${time}:00Z`),
  );
}

/** An hour's label in a grid's gutter: „09:00“, „9 AM“. */
export function hourLabel(hour: number, tag: string): string {
  const at = new Date(Date.UTC(1970, 0, 1, hour));
  return tag.startsWith("en")
    ? formatter(tag, { hour: "numeric" }).format(at)
    : formatter(tag, { hour: "2-digit", minute: "2-digit" }).format(at);
}

/**
 * What a period is called over its calendar: the month and its year („Dezember 2026“), a week's
 * days with its number („14.–20. Dez. 2026 · KW 51“), a day in full. A week names the seven
 * days in sight, from `first` (`weekFrom`); its number stands only while they are one calendar
 * week, so seven days from a Wednesday are their dates alone („16.–22. Dez. 2026“). `short` is
 * for a phone's row: a week without its year („14.–20. Dez. · KW 51“), a day with its names cut
 * („Do., 17. Dez. 2026“).
 */
export function periodTitle(
  span: DatabaseCalendarSpan,
  day: string,
  tag: string,
  week: (number: number) => string,
  short = false,
  first?: string | null,
): string {
  switch (span) {
    case "month":
      return formatter(tag, { month: "long", year: "numeric" }).format(dateOf(day));
    case "week": {
      const { from, to } = daysInSight("week", day, first);
      const days = formatter(tag, {
        day: "numeric",
        month: "short",
        ...(short ? {} : { year: "numeric" }),
      }).formatRange(dateOf(from), dateOf(to));
      return weekdayOf(from) === 0 ? `${days} · ${week(isoWeek(from))}` : days;
    }
    case "day":
      return short
        ? formatter(tag, {
            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric",
          }).format(dateOf(day))
        : fullDay(day, tag);
    default: {
      const never: never = span;
      return never;
    }
  }
}
