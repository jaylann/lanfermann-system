/**
 * Where a record may go on a calendar: one answer for a carry, the keys and the date sheet of
 * „Verschieben auf …“. Pure (`calendar-rules.test.ts`).
 */
import { DEFAULT_TIME } from "@/internal/iso-date";

import type { DatabaseProperty, DatabaseValue } from "../types";
import type { CalendarLanding } from "./calendar-scope";
import { SLOT_MINUTES, timeOfRow } from "./calendar-slots";
import { minutesOf, momentOf, timeOfMinutes, valueOf } from "./calendar-time";

/** Whether a day (`"2026-12-21"`) or a moment (`"2026-12-21T09:30"`) is taken. */
export type TakesDate = (at: string) => boolean;

const LAST_MINUTE = 24 * 60 - 1;

/** The property's values carry a time of day. */
export function holdsTime(property: DatabaseProperty): boolean {
  return property.type === "date" && property.time === true;
}

/** The property's values are asked to carry a time: one that is there is not given up. */
export function needsTime(property: DatabaseProperty): boolean {
  return property.type === "date" && property.time === true && property.timeRequired === true;
}

/**
 * The value of a quarter hour's row in a day's column: the day and its time, or the day alone
 * where the property holds no times.
 */
export function valueAtRow(property: DatabaseProperty, day: string, row: number): string {
  return valueOf(day, holdsTime(property) ? timeOfRow(row) : null);
}

/**
 * What a press on a place starts a record with: the quarter hour of a column's row, or the day
 * alone. `null` where `takes` refuses it, and in the strip of days alone where every date has its
 * time. For a day's name, which stands for a whole day, see `startOn`.
 */
export function startAt(
  property: DatabaseProperty,
  { day, row, strip }: CalendarLanding,
  takes: TakesDate,
): string | null {
  if (strip && needsTime(property)) return null;
  const at = row === null ? day : valueAtRow(property, day, row);
  return takes(at) ? at : null;
}

/**
 * Whether a record may go to `at`, as far as its time goes: with `timeRequired` one that has a
 * time (`now`, its value) keeps one, and one on a day alone goes to a day alone as well.
 */
export function hasTimeAsked(
  property: DatabaseProperty,
  at: string,
  now: DatabaseValue | undefined,
): boolean {
  const timed = (value: DatabaseValue | undefined) => (momentOf(value)?.time ?? null) !== null;
  return !needsTime(property) || !timed(now) || timed(at);
}

/**
 * What a new record starts with on a day of a week: the day alone, or, where every value has its
 * time (`needsTime`), the first quarter hour `takes` allows from the start of a working day on,
 * else the last one before it. `null` where the day takes none.
 */
export function startOn(property: DatabaseProperty, day: string, takes: TakesDate): string | null {
  if (!needsTime(property)) return takes(day) ? day : null;
  const from = minutesOf(DEFAULT_TIME);
  const at = (minute: number) => valueOf(day, timeOfMinutes(minute));
  for (let minute = from; minute <= LAST_MINUTE; minute += SLOT_MINUTES) {
    if (takes(at(minute))) return at(minute);
  }
  for (let minute = from - SLOT_MINUTES; minute >= 0; minute -= SLOT_MINUTES) {
    if (takes(at(minute))) return at(minute);
  }
  return null;
}

/**
 * The first and the last time of a day that `takes` allows, to the minute; `null` where it
 * allows none. It is asked for every quarter hour, then for the minutes around the two found.
 * An end that is the day's own is left out, so a time field names only a limit that is one.
 */
export function timesTaken(day: string, takes: TakesDate): { min?: string; max?: string } | null {
  const ok = (minute: number) => takes(valueOf(day, timeOfMinutes(minute)));
  let first = 0;
  while (first <= LAST_MINUTE && !ok(first)) first += SLOT_MINUTES;
  // The day's last minutes lie past its last quarter hour.
  if (first > LAST_MINUTE) {
    if (!ok(LAST_MINUTE)) return null;
    first = LAST_MINUTE;
  }
  while (first > 0 && ok(first - 1)) first -= 1;
  let last = LAST_MINUTE;
  if (!ok(last)) {
    last = LAST_MINUTE + 1 - SLOT_MINUTES;
    while (last > first && !ok(last)) last -= SLOT_MINUTES;
    last = Math.max(first, last);
    while (last < LAST_MINUTE && ok(last + 1)) last += 1;
  }
  return {
    min: first === 0 ? undefined : timeOfMinutes(first),
    max: last === LAST_MINUTE ? undefined : timeOfMinutes(last),
  };
}
