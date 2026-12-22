/**
 * The maths of charts made of cells: a calendar of days laid out by week (`Heatmap`). The steps
 * a count is sorted into are the heat scale (`components/heatmap/heat-scale.ts`).
 *
 * Every time here is a wall time (`internal/wall-time.ts`): a day is its midnight in UTC, whatever
 * the zone it was read in, so a day with a change to summer time is as long as any other and a
 * server and a browser lay out the same grid. Weeks start on Monday, as the German calendar does.
 * Pure and server-safe.
 */

const DAY = 86_400_000;

/** Midnight of the day `time` falls on. */
export function startOfDay(time: number): number {
  return Math.floor(time / DAY) * DAY;
}

/** Midnight of the Monday of the week `time` falls in. */
export function mondayOf(time: number): number {
  return startOfDay(time) - weekday(time) * DAY;
}

/** The place of a day in its week: 0 for Monday to 6 for Sunday. */
export function weekday(time: number): number {
  return (new Date(time).getUTCDay() + 6) % 7;
}

/** How many calendar days lie from `from` to `to` (any time on each). */
export function daysBetween(from: number, to: number): number {
  return (startOfDay(to) - startOfDay(from)) / DAY;
}

export type CalendarDay = {
  /** Midnight of the day. */
  time: number;
  /** The week it stands in, from 0 for the week of the first day. */
  column: number;
  /** Its weekday, from 0 for Monday. */
  row: number;
};

export type CalendarMonth = {
  /** Midnight of the 1st (or of the first day shown, for the month the calendar opens in). */
  time: number;
  /** The week its label stands over. */
  column: number;
};

export type Calendar = {
  days: CalendarDay[];
  /** How many weeks the calendar spans. */
  columns: number;
  /** The months to name above it, each over the first week that begins in it. */
  months: CalendarMonth[];
};

/**
 * The days from `start` to `end`, both included, laid out in weeks: a column per week, Monday
 * at the top. The first and last week may be partial. A month is named over the first week
 * whose Monday falls in it; the month the calendar opens in only if at least two of its weeks
 * show, so its name is never squeezed against the next one.
 */
export function calendar(start: number, end: number): Calendar {
  const first = startOfDay(start);
  const last = startOfDay(end);
  if (last < first) return { days: [], columns: 0, months: [] };
  const origin = mondayOf(first);
  const days: CalendarDay[] = [];
  for (let time = first; time <= last; time += DAY) {
    days.push({ time, column: Math.floor(daysBetween(origin, time) / 7), row: weekday(time) });
  }
  const columns = (days.at(-1)?.column ?? -1) + 1;

  const months: CalendarMonth[] = [];
  for (let column = 0; column < columns; column++) {
    const shown = new Date(column === 0 ? first : origin + column * 7 * DAY);
    const previous = months.at(-1);
    const month = shown.getUTCFullYear() * 12 + shown.getUTCMonth();
    if (previous) {
      const before = new Date(previous.time);
      if (before.getUTCFullYear() * 12 + before.getUTCMonth() === month) continue;
    }
    months.push({ time: shown.getTime(), column });
  }
  // The month the calendar opens in, if it shows for less than two weeks before the next.
  if (months.length > 1 && months[1]!.column - months[0]!.column < 2) months.shift();
  return { days, columns, months };
}

/** A day as `"2026-11-14"`, to look a day up by. */
export function dayKey(time: number): string {
  return new Date(time).toISOString().slice(0, 10);
}
