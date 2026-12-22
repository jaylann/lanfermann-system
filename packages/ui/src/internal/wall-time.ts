/**
 * What the clocks and the calendar of a place say. A moment is one everywhere (milliseconds since
 * the epoch); its wall time is the date and the time of day it has in a time zone, kept as the
 * milliseconds of that date and time in UTC, so it is counted with `Date`'s UTC methods and
 * written with `timeZone: "UTC"`, the same wherever the code runs.
 *
 * A day of the calendar (`"2026-10-25"`) has a wall time and no moment of its own: a server in
 * UTC and a reader in Berlin agree on the day and not on when it starts.
 *
 * A zone left out is the one the code runs in. Pure and server-safe.
 */

import type { TimeValue } from "@/lib/format";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** An ISO date (`2026-11-14`), or a month (`2026-11`) or a year (`2026`) written without a day. */
const ISO_CALENDAR = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/;

/** An ISO date with a time and no zone: `2026-11-14T09:30`, or with a space, as SQL writes it. */
const ISO_LOCAL = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/;

/** The wall time a string says by itself, without a zone; undefined where it names a moment. */
function writtenWallTime(value: TimeValue): number | undefined {
  if (typeof value !== "string") return undefined;
  const day = ISO_CALENDAR.exec(value);
  if (day) return Date.UTC(Number(day[1]), Number(day[2] ?? 1) - 1, Number(day[3] ?? 1));
  return ISO_LOCAL.test(value) ? Date.parse(`${value.replace(" ", "T")}Z`) : undefined;
}

const formats = new Map<string, Intl.DateTimeFormat>();

/** How far a zone's clocks are ahead of UTC at a moment, asked of `Intl`. */
function readOffset(time: number, zone: string): number {
  let format = formats.get(zone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    formats.set(zone, format);
  }
  const parts = format.formatToParts(time);
  const part = (type: string) => Number(parts.find((each) => each.type === type)?.value);
  const wall = Date.UTC(
    part("year"),
    part("month") - 1,
    part("day"),
    part("hour"),
    part("minute"),
    part("second"),
  );
  return wall - Math.floor(time / 1000) * 1000;
}

const offsets = new Map<string, Map<number, number>>();

/**
 * The same, asked once per day: a chart of hours walks thousands of moments, and `Intl` is slow.
 * A day (in UTC) that begins and ends with one offset has it throughout; in one that does not,
 * the clocks change, and each moment is asked for.
 */
function offsetAt(time: number, zone: string): number {
  const days = offsets.get(zone) ?? new Map<number, number>();
  offsets.set(zone, days);
  const atStartOf = (day: number) => {
    const offset = days.get(day) ?? readOffset(day * DAY, zone);
    days.set(day, offset);
    return offset;
  };
  const day = Math.floor(time / DAY);
  const offset = atStartOf(day);
  return offset === atStartOf(day + 1) ? offset : readOffset(time, zone);
}

/** The wall time of a moment in `zone`. */
export function wallTimeOf(time: number, zone?: string): number {
  if (zone === "UTC" || !Number.isFinite(time)) return time;
  if (zone !== undefined) return time + offsetAt(time, zone);
  const date = new Date(time);
  return Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
    date.getMilliseconds(),
  );
}

/**
 * The moment the clocks of `zone` show a wall time, as `Date` reads one: an hour that comes twice
 * (the end of summer time) is the first of the two, one that is skipped (its start) lies as far
 * after the change as it was written after it.
 */
export function momentOfWallTime(wall: number, zone?: string): number {
  if (zone === "UTC" || !Number.isFinite(wall)) return wall;
  if (zone === undefined) {
    const at = new Date(wall);
    return new Date(
      at.getUTCFullYear(),
      at.getUTCMonth(),
      at.getUTCDate(),
      at.getUTCHours(),
      at.getUTCMinutes(),
      at.getUTCSeconds(),
      at.getUTCMilliseconds(),
    ).getTime();
  }
  const before = wall - offsetAt(wall - DAY, zone);
  if (wallTimeOf(before, zone) === wall) return before;
  const after = wall - offsetAt(wall + DAY, zone);
  return wallTimeOf(after, zone) === wall ? after : before;
}

/**
 * When a value is, in `zone`: a string that names none (`"2026-11-14"`, `"2026-11-14T09:30"`) is
 * that day's midnight or that time there; everything else is a moment already.
 */
export function momentIn(value: TimeValue, zone?: string): number {
  const written = writtenWallTime(value);
  if (written !== undefined) return momentOfWallTime(written, zone);
  return typeof value === "number" ? value : new Date(value).getTime();
}

/**
 * Where a value stands on the calendar of `zone`: a string that names no zone at what it says,
 * wherever it is read, and a moment at its wall time there.
 */
export function calendarTimeOf(value: TimeValue, zone?: string): number {
  return writtenWallTime(value) ?? wallTimeOf(momentIn(value, zone), zone);
}
