/**
 * Which points of a time chart are still being counted (`incomplete`): from the first of them
 * on, its line is dashed.
 *
 * A moment counts as markers do (`markers.ts`): a point is still being counted where its stretch
 * (its day, its month, as many units as the points stand apart) ends after the moment, so on a
 * chart of days an estimate from noon on the 17th takes in the whole 17th. A moment in a stretch
 * no point stands for (a day missing from the data) leaves the next point the first one.
 *
 * Pure and server-safe.
 */

import { stretchEnds } from "./markers";
import type { ChartClock, TimeValue } from "./time";

/**
 * What a time chart still counts: `true` its last point (today, this month), `{ from }` every
 * point from a moment on (a `Date`, an ISO string or milliseconds, as `x`), `{ last }` the last
 * few points. An object, as a bare number would read as milliseconds.
 */
export type ChartIncomplete = boolean | { from: TimeValue } | { last: number };

/** The first of `length` values still being counted, where that is told as a count; null for none. */
export function lastIncomplete(
  incomplete: boolean | { last: number } | undefined,
  length: number,
): number | null {
  if (!incomplete || length === 0) return null;
  if (incomplete === true) return length - 1;
  const count = Math.floor(incomplete.last);
  return count >= 1 ? Math.max(0, length - count) : null;
}

/**
 * The index of the first point still being counted among the points at `times` (sorted, oldest
 * first), each of which stands for one unit of the chart's `clock`; null where none is. A moment
 * before the first point, or a count at least as large as the data, gives 0: every point.
 */
export function firstIncomplete(
  incomplete: ChartIncomplete | undefined,
  times: readonly number[],
  clock: ChartClock,
): number | null {
  if (typeof incomplete !== "object" || "last" in incomplete) {
    return lastIncomplete(incomplete, times.length);
  }
  if (times.length === 0) return null;
  const from = clock.read(incomplete.from);
  if (!Number.isFinite(from)) return null;
  const endOf = stretchEnds(times, clock);
  const first = times.findIndex((_, index) => endOf(index) > from);
  return first === -1 ? null : first;
}
