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

import { stretchEnd, unitsApart } from "./markers";
import { type TimeInterval, type TimeValue, toTime } from "./time";

/**
 * What a time chart still counts: `true` its last point (today, this month), `{ from }` every
 * point from a moment on (a `Date`, an ISO string or milliseconds, as `x`), `{ last }` the last
 * few points. An object, as a bare number would read as milliseconds.
 */
export type ChartIncomplete = boolean | { from: TimeValue } | { last: number };

/**
 * The index of the first point still being counted among the points at `times` (sorted, oldest
 * first), each of which stands for one `interval`; null where none is. A moment before the first
 * point, or a count at least as large as the data, gives 0: every point.
 */
export function firstIncomplete(
  incomplete: ChartIncomplete | undefined,
  times: readonly number[],
  interval: TimeInterval,
): number | null {
  if (incomplete === undefined || incomplete === false || times.length === 0) return null;
  if (incomplete === true) return times.length - 1;
  if ("last" in incomplete) {
    const count = Math.floor(incomplete.last);
    return count >= 1 ? Math.max(0, times.length - count) : null;
  }
  const from = toTime(incomplete.from);
  if (!Number.isFinite(from)) return null;
  const count = unitsApart(times, interval);
  const first = times.findIndex((time) => stretchEnd(time, interval, count) > from);
  return first === -1 ? null : first;
}
