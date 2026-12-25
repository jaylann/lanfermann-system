/**
 * What a `RateChart` reads from the counts it is handed: where each stretch stands across the plot,
 * its share, the room chance gives it around the usual, and what follows from the two.
 *
 * Pure and server-safe.
 */

import {
  type Confidence,
  type Counted,
  enoughFor,
  type Room,
  roomOf,
  sideOf,
  totalOf,
  usualOf,
  type Verdict,
  verdictOf,
} from "@/internal/chart/chance";
import { type ChartIncomplete, lastIncomplete } from "@/internal/chart/incomplete";
import {
  type ChartMarker,
  type MarkerPlaces,
  placeMarkers,
  stretchEnd,
  stretchEnds,
} from "@/internal/chart/markers";
import { extent, known as isKnown, share as shareIn } from "@/internal/chart/scale";
import {
  type ChartClock,
  chartClock,
  pointTimes,
  type TimeInterval,
  type TimeValue,
  unitStart,
} from "@/internal/chart/time";
import type { Direction } from "@/internal/chart/usual";

/** A stretch of time and what was counted in it (`data` of a `RateChart`). */
export type RateStretch = {
  /** When it begins: its first day, or its hour. A `Date`, an ISO string or milliseconds. */
  from: TimeValue;
  /**
   * The last day (or hour) that belongs to it, itself included: `"2026-02-15"` for four weeks from
   * the 19th of January on. Left out, a stretch lasts as long as they usually stand apart: a month
   * for the first of each month. Name it where a stretch is no whole unit of the calendar, or where
   * they are not equally long: each is drawn as wide as it is long.
   */
  to?: TimeValue;
  /** How many of them did: the orders. `null` where nobody knows, which is no 0. */
  part: number | null;
  /** Out of how many: the visits. */
  whole: number | null;
  /**
   * Whether it really differs from the usual, where the page judges that by a rule of its own and says
   * it in its words too: the chart then names the same stretches. Left out, `confidence` tells it. The
   * ground gives way to the verdict, so let it come from a rule much like that one. One counted on too
   * few is said to be so all the same, unless this is `true`.
   */
  unusual?: boolean;
};

/**
 * What a course is held against (`usual` of a `RateChart`): a share, what it was counted on, or a share
 * and about how many it rests on.
 */
export type RateUsual = number | { part: number; whole: number } | { rate: number; about: number };

/** A stretch as it is read. */
export type Read = {
  index: number;
  /** The caller's own object. */
  own: RateStretch;
  /**
   * Its first moment on the course's clock, and its last day (or hour) where it is not one whole
   * unit of that clock, whose name says it: four weeks, a quarter, a month counted from the 12th on.
   */
  start: number;
  last: number | null;
  /** Where it is over: the first moment that is no longer in it. */
  end: number;
  /** Its two ends and its middle across the plot, 0 to 1. */
  left: number;
  right: number;
  x: number;
  part: number | null;
  whole: number | null;
  share: number | null;
  /** What chance allows around the usual, as it is drawn; null where that says nothing. */
  room: Room | null;
  verdict: Verdict;
  /** It is still being counted. */
  open: boolean;
  /** It goes on where the one before it ended. */
  goesOn: boolean;
};

export type Course = {
  stretches: readonly Read[];
  /** The moments the stretches stand for, oldest first, and the clock they are read by. */
  times: readonly number[];
  clock: ChartClock;
  start: number;
  end: number;
  /** The usual share; null where there is nothing to hold a stretch against. */
  usual: number | null;
  /** What the usual rests on, where that was named with it: its counts, or about how many. */
  usualOn: Exclude<RateUsual, number> | null;
  /** Whether the counts are a share: each of `part` one of `whole`. */
  share: boolean;
  /** The shares at the foot and at the head of the plot. */
  domain: [number, number];
};

/** From here on stretches stand so close that no eye reads one by itself. */
export const MANY = 40;

/** How far a stretch among many looks to either side for the room it is drawn with. */
const AROUND = 4;

/** How much wider or narrower than another a room may be to be evened out with it. */
const ALIKE = 1.6;

const widthOf = ({ low, high }: Room) => high - low;

/**
 * The rooms as they are drawn among many. A ground that follows every single count is a saw there
 * whose teeth say nothing, so each room is evened out over its neighbours that were counted on
 * about as many. One counted on ten times as many keeps its own, and so does one that would lie on
 * the wrong side of the evened edge: what a stretch is, its own count decides, and the ground says
 * the same.
 */
function evened(stretches: readonly Read[]): Read[] {
  return stretches.map((one, index) => {
    const { room, share, verdict } = one;
    if (!room || share === null) return one;
    const near = stretches
      .slice(Math.max(0, index - AROUND), index + AROUND + 1)
      .flatMap((other) => (other.room ? [other.room] : []))
      .filter((other) => {
        const times = widthOf(other) / widthOf(room);
        return times < ALIKE && times > 1 / ALIKE;
      });
    if (near.length === 0) return one;
    const even = (side: keyof Room) =>
      near.reduce((sum, other) => sum + other[side], 0) / near.length;
    const drawn = { low: even("low"), high: even("high") };
    return sideOf(share, drawn) === verdict ? { ...one, room: drawn } : one;
  });
}

/** A count as it can be reckoned with: anything that is no number is not known. */
const counted = (count: number | null | undefined) => (isKnown(count) ? count : null);

/**
 * As far into the unit that begins at `next` as `start` is into its own: the 12th of the next month,
 * the 1st of April of the next year, or the last day of a month that is too short for it. Months and
 * years are read on a clock that knows no zone (`chartClock`).
 */
function sameDayOf(next: number, start: number, interval: TimeInterval): number {
  const [from, unit] = [new Date(start), new Date(next)];
  const month = interval === "year" ? from.getUTCMonth() : unit.getUTCMonth();
  const days = new Date(Date.UTC(unit.getUTCFullYear(), month + 1, 0)).getUTCDate();
  return Date.UTC(unit.getUTCFullYear(), month, Math.min(from.getUTCDate(), days));
}

/** Whether a number can be a rate at all; one that is a `share` is no more than the whole. */
const isRate = (value: number | undefined, share: boolean): value is number =>
  isKnown(value) && value >= 0 && (!share || value <= 1);

/**
 * The usual a caller names, and how many it was counted on: Infinity for a rate by itself, which is
 * taken as exact, and whole ones where it is `about` so many. Null for what is none.
 */
function namedUsual(
  given: RateUsual | undefined,
  share: boolean,
): { usual: number; on: number; about: boolean } | null {
  const about = typeof given === "object" && "about" in given;
  const [usual, on] =
    typeof given !== "object"
      ? [given, Infinity]
      : "about" in given
        ? [given.rate, Math.round(given.about)]
        : [given.part / given.whole, given.whole];
  return isRate(usual, share) && on > 0 ? { usual, on, about } : null;
}

/** The verdict on a stretch, which is the page's where it gives one (`unusual`). */
function judged(told: Verdict, share: number | null, usual: number, own?: boolean): Verdict {
  if (own === undefined || share === null) return told;
  if (own && share !== usual) return share > usual ? "above" : "below";
  return told === "few" ? told : "within";
}

/**
 * The room of a stretch, ending at a share it is not to hold and reaching to one it is: its own, where
 * the verdict is the chart's.
 */
function heldTo({ low, high }: Room, share: number, verdict: Verdict): Room {
  if (verdict === "above") return { low, high: Math.min(high, share) };
  if (verdict === "below") return { low: Math.max(low, share), high };
  return { low: Math.min(low, share), high: Math.max(high, share) };
}

export function courseOf(
  data: readonly RateStretch[],
  {
    usual: given,
    share: isShare = true,
    confidence,
    interval,
    zone,
  }: {
    usual?: RateUsual;
    share?: boolean;
    confidence?: Confidence;
    interval?: TimeInterval;
    zone?: string;
  },
): Course {
  const values = data.map(({ from }) => from);
  const inferred = chartClock(values, { interval, zone });
  // Four weeks that name their last day are 28 days, not a month: each begins on its own day.
  const named = data.some(({ to }) => to !== undefined);
  const clock: ChartClock =
    named && interval === undefined && inferred.interval !== "hour"
      ? { ...inferred, interval: "day" }
      : inferred;
  const points = pointTimes(values, clock, zone);
  const times = points.map(({ time }) => time);
  // A stretch begins and ends with a day, or with an hour where they are hours apart.
  const unit = clock.interval === "hour" ? "hour" : "day";
  const endOf = stretchEnds(times, clock);
  const starts = times.map((time) => unitStart(time, unit, clock.zone));
  const spans = points.map(({ index }, place) => {
    const start = starts[place]!;
    const { to } = data[index]!;
    const lastDay = to === undefined ? Number.NaN : clock.read(to);
    const says = lastDay >= start;
    // A month counted from the 12th on reaches as far into the next one.
    const within = start > unitStart(start, clock.interval, clock.zone);
    const over = says
      ? stretchEnd(lastDay, unit, 1, clock.zone)
      : within
        ? sameDayOf(endOf(place), start, clock.interval)
        : endOf(place);
    // Two that overlap meet where the later one begins.
    const end = Math.min(over, starts[place + 1] ?? over);
    const whole = !within && end === stretchEnd(start, clock.interval, 1, clock.zone);
    const last = whole ? null : says ? lastDay : unitStart(end - 1, unit, clock.zone);
    return { start, last, end };
  });
  const [start, end] = [spans[0]?.start ?? 0, spans.at(-1)?.end ?? 0];

  const known = points.map(({ index }): Counted => {
    const [part, whole] = [counted(data[index]!.part), counted(data[index]!.whole)];
    return part === null || whole === null ? { part: null, whole: null } : { part, whole };
  });
  // One stretch by itself is its own usual: nothing to hold it against.
  const compared = known.filter(({ whole }) => whole !== null && whole > 0).length > 1;
  const { usual, on, about } = namedUsual(given, isShare) ?? {
    usual: compared ? usualOf(known) : null,
    on: Infinity,
    about: false,
  };

  const against = { on, about, share: isShare };
  const read = known.map((one, index): Read => {
    const span = spans[index]!;
    const before = spans[index - 1];
    const own = data[points[index]!.index]!;
    const share = one.part === null || !one.whole ? null : one.part / one.whole;
    const told = usual === null ? "few" : verdictOf(one, usual, confidence, against);
    const verdict = usual === null ? told : judged(told, share, usual, own.unusual);
    // Of too few that the page calls clear, the widest room the chart would draw of its own: theirs
    // may be as high as the whole scale, and every other stretch flat beside it.
    const cases = usual !== null && told === "few" ? enoughFor(usual, isShare) : 0;
    const room =
      usual === null || share === null || verdict === "few"
        ? null
        : heldTo(roomOf(usual, Math.max(one.whole!, cases), confidence, against), share, verdict);
    const [left, right] = [shareIn(span.start, [start, end]), shareIn(span.end, [start, end])];
    return {
      ...one,
      index,
      own,
      start: span.start,
      last: span.last,
      end: span.end,
      left,
      right,
      x: (left + right) / 2,
      share,
      room,
      verdict,
      open: false,
      // Half a stretch without a word is a hole as one that is not known.
      goesOn: before !== undefined && span.start - before.end < (before.end - before.start) / 2,
    };
  });

  const stretches = read.length > MANY ? evened(read) : read;

  // The scale holds every value and every room: one that is cut off would end where it doesn't.
  const [low, high] = extent([
    usual,
    ...stretches.flatMap((one) => (says(one) ? [one.share, one.room?.low, one.room?.high] : [])),
  ]) ?? [0, 0];
  return {
    stretches,
    times,
    clock,
    start,
    end,
    usual,
    usualOn: typeof given === "object" && on < Infinity ? given : null,
    share: isShare,
    // Nothing but the usual: it stands half way up.
    domain: high > low ? [low, high] : [(usual ?? 0) - 1, (usual ?? 0) + 1],
  };
}

/** Whether a level can stand in the plot of a course: a rate as its own are (`target`). */
export const isLevel = (value: number | undefined, { share }: Course): value is number =>
  isRate(value, share);

/** A course whose scale also holds a level the caller draws in it. */
export const reaching = (course: Course, level: number | undefined): Course => {
  const [low, high] = course.domain;
  return level === undefined || (level >= low && level <= high)
    ? course
    : { ...course, domain: [Math.min(low, level), Math.max(high, level)] };
};

/**
 * The first stretch that is still being counted (`incomplete`), Infinity where none is: of a moment
 * the one it lies in, by where that really ends, or the next one after a hole.
 */
export function openFrom({ stretches, clock }: Course, incomplete?: ChartIncomplete): number {
  if (typeof incomplete !== "object" || "last" in incomplete)
    return lastIncomplete(incomplete, stretches.length) ?? Infinity;
  const from = clock.read(incomplete.from);
  const first = stretches.findIndex(({ end }) => end > from);
  return first === -1 ? Infinity : first;
}

/** A course whose stretches from `first` on are still being counted. */
export const countingFrom = (course: Course, first: number): Course =>
  first < course.stretches.length
    ? {
        ...course,
        stretches: course.stretches.map((one) =>
          one.index < first ? one : { ...one, open: true },
        ),
      }
    : course;

/**
 * Which stretch each marker belongs to: the one that holds its day, also where they are not equally
 * long; one in a hole between two belongs to the nearer. One outside of the course is left out.
 */
export function placesOf<M extends ChartMarker>(
  markers: readonly M[],
  { stretches, times, clock, start, end }: Course,
): MarkerPlaces<M> {
  /** Each moment as the start of the stretch it belongs to: `placeMarkers` then counts no units. */
  const holder = (time: number) => {
    if (time < start) return -Number.MAX_VALUE;
    if (time >= end) return Number.MAX_VALUE;
    const next = stretches.findIndex((one) => time < one.end);
    const [before, one] = [stretches[next - 1], stretches[next]];
    // A moment that cannot be read belongs nowhere.
    if (!one) return time;
    return before && one.start - time > time - before.end ? before.start : one.start;
  };
  // By the day, not the month: two may begin in one.
  const interval = clock.interval === "hour" ? "hour" : "day";
  const read = (value: TimeValue) => holder(clock.read(value));
  return placeMarkers(markers, times, { ...clock, interval, read });
}

/** Whether a stretch has a share that says something. */
export const says = ({ share, verdict }: Read) => share !== null && verdict !== "few";

/**
 * What was counted in all stretches together, where none of them holds enough to say anything; null
 * where one does, or where there is nothing they could be held against.
 */
export function tooFewIn({ stretches, usual }: Course): { part: number; whole: number } | null {
  if (usual === null || stretches.some(says)) return null;
  return stretches.some(({ share }) => share !== null) ? totalOf(stretches) : null;
}

/** The side of the usual a stretch clearly stands on; null for any other. */
export const directionOf = ({ verdict }: Pick<Read, "verdict">): Direction | null =>
  verdict === "above" ? "more" : verdict === "below" ? "less" : null;

/** The stretches of `list` in runs without a hole. */
export function runsOf(list: readonly Read[]): Read[][] {
  const runs: Read[][] = [];
  for (const one of list) {
    const run = runs.at(-1);
    if (run && one.goesOn && run.at(-1)!.index === one.index - 1) run.push(one);
    else runs.push([one]);
  }
  return runs;
}
