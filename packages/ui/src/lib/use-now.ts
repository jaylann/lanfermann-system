"use client";

import { useSyncExternalStore } from "react";

import { clockOf } from "@/internal/clock";
import { SERVER_ZONE } from "@/internal/use-zone";
import { momentIn } from "@/internal/wall-time";
import type { TimeValue } from "@/lib/format";

/**
 * The time, in milliseconds since the epoch, read again every `every` ms while the component is
 * on screen: for a figure that counts on („läuft seit 12 s“, „noch 4 Min.“), a clock, or the `now`
 * that several `formatRelativeTime` calls share. A lone „vor 5 Minuten“ is a `RelativeTime`,
 * which keeps up by itself.
 *
 * It ticks on whole periods of the wall clock: `useNow(1000)` on the second, `useNow(60_000)` on
 * the minute. Everyone who asks for one period shares one timer (`RelativeTime` too, on its
 * quarter of a minute), so a hundred counters cost one. In a tab that is hidden it stands still,
 * and it catches up at once when the tab comes back. The timer goes with the last reader.
 *
 * `from` is the server's moment, the one the request was answered at. The server's page and the
 * browser's first render both show it, so they agree; from then on the reader's clock counts.
 * Give it with its time (`new Date()`, an ISO string with a time, milliseconds); a string that
 * names no zone is read in Berlin's on both sides, as `RelativeTime` does. Without `from` the time is `undefined` there, because a
 * page rendered ahead of time has no present to read, and the browser fills it in once it has
 * started. A `from` that changes later (a page fetched again) is not read: the clock already
 * counts the present.
 *
 * A time of day shown from it is written in a fixed zone (`timeZone`) until the page has
 * started, as `RelativeTime` does: the server's zone is not the reader's, and the first render
 * has to match. `every` is a constant, not a value worked out anew on each render.
 *
 * The server's clock is not carried on: after the first render the reader's clock counts, so on
 * a device whose clock is off a count from `from` is off by as much.
 *
 * Milliseconds and not a `Date`: they go into `RelativeTime`'s `now` and `formatRelativeTime` as
 * they are, two of them are subtracted for a duration, and the same moment is the same value.
 */
export function useNow(every: number, from: TimeValue): number;
/**
 * The time, read again every `every` ms, for a part that is not drawn on a server or can wait
 * for the browser: without `from` it is `undefined` on the server and while its page hydrates.
 */
export function useNow(every: number, from?: TimeValue): number | undefined;
export function useNow(every: number, from?: TimeValue): number | undefined {
  const clock = clockOf(every);
  const server = from === undefined ? undefined : momentIn(from, SERVER_ZONE);
  return useSyncExternalStore<number | undefined>(clock.subscribe, clock.read, () => server);
}
