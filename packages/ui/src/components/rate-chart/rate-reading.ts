/**
 * What a `RateChart` reads from the counts it is handed: where each stretch stands across the plot,
 * its share, the room chance gives it around the usual, and what follows from the two. And where
 * the figures of the clearest ones find room in the plot.
 *
 * Pure and server-safe.
 */

import {
  type Confidence,
  type Counted,
  type Room,
  roomOf,
  usualOf,
  type Verdict,
  verdictOf,
} from "@/internal/chart/chance";
import { type ChartIncomplete, firstIncomplete } from "@/internal/chart/incomplete";
import {
  type ChartMarker,
  type MarkerPlaces,
  placeMarkers,
  stretchEnd,
  stretchEnds,
} from "@/internal/chart/markers";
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
};

/** A stretch as it is read. */
export type Read = {
  index: number;
  /** The caller's own object. */
  own: RateStretch;
  /**
   * Its first moment on the course's clock, and its last day where its unit does not say it: where
   * the caller names one, or a month is counted from the 12th on.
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
    const [low, high] = [even("low"), even("high")];
    const lies = share < low ? "below" : share > high ? "above" : "within";
    return lies === verdict ? { ...one, room: { low, high } } : one;
  });
}

/** A count as it can be reckoned with: anything that is no number is not known. */
const counted = (count: number | null | undefined) =>
  typeof count === "number" && Number.isFinite(count) ? count : null;

/** More than the hour a day is shorter or longer by when the clocks change, in ms. */
const CHANGE = 2 * 3_600_000;

/** Whether a number is a share at all. */
const isShare = (value: number | undefined): value is number =>
  value !== undefined && value >= 0 && value <= 1;

export function courseOf(
  data: readonly RateStretch[],
  {
    usual: given,
    confidence,
    incomplete,
    interval,
    zone,
  }: {
    usual?: number;
    confidence?: Confidence;
    incomplete?: ChartIncomplete;
    interval?: TimeInterval;
    zone?: string;
  } = {},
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
    const until = to === undefined ? Number.NaN : clock.read(to);
    const named = until >= start ? until : null;
    // A month counted from the 12th on reaches as far into the next one.
    const into = start - unitStart(start, clock.interval, clock.zone);
    const over =
      named !== null
        ? stretchEnd(named, unit, 1, clock.zone)
        : into > 0
          ? unitStart(endOf(place) + into + CHANGE, unit, clock.zone)
          : endOf(place);
    // Two that overlap meet where the later one begins.
    const end = Math.min(over, starts[place + 1] ?? over);
    return { start, last: named ?? (into > 0 ? unitStart(end - 1, unit, clock.zone) : null), end };
  });
  const [start, end] = [spans[0]?.start ?? 0, spans.at(-1)?.end ?? 0];
  const across = (time: number) => (end > start ? (time - start) / (end - start) : 0);

  const known = points.map(({ index }): Counted => {
    const [part, whole] = [counted(data[index]!.part), counted(data[index]!.whole)];
    return part === null || whole === null ? { part: null, whole: null } : { part, whole };
  });
  // One stretch by itself is its own usual: nothing to hold it against.
  const compared = known.filter(({ whole }) => whole !== null).length > 1;
  const usual = isShare(given) ? given : compared ? usualOf(known) : null;
  const counting = firstIncomplete(incomplete, times, clock) ?? Infinity;

  const read = known.map((one, index): Read => {
    const span = spans[index]!;
    const before = spans[index - 1];
    const verdict = usual === null ? "few" : verdictOf(one, usual, confidence);
    const [left, right] = [across(span.start), across(span.end)];
    return {
      ...one,
      index,
      own: data[points[index]!.index]!,
      start: span.start,
      last: span.last,
      end: span.end,
      left,
      right,
      x: (left + right) / 2,
      share: one.part === null || !one.whole ? null : one.part / one.whole,
      room:
        usual === null || !one.whole || verdict === "few"
          ? null
          : roomOf(usual, one.whole, confidence),
      verdict,
      open: index >= counting,
      // Half a stretch without a word is a hole as one that is not known.
      goesOn: before !== undefined && span.start - before.end < (before.end - before.start) / 2,
    };
  });

  const stretches = read.length > MANY ? evened(read) : read;

  // The scale holds every value and every room: one that is cut off would end where it doesn't.
  const heights = [
    ...(usual === null ? [] : [usual]),
    ...stretches.flatMap(({ share, verdict, room }) => [
      ...(share !== null && verdict !== "few" ? [share] : []),
      ...(room ? [room.low, room.high] : []),
    ]),
  ];
  const [low, high] = [Math.min(...heights), Math.max(...heights)];
  return {
    stretches,
    times,
    clock,
    start,
    end,
    usual,
    // Nothing but the usual: it stands half way up.
    domain: high > low ? [low, high] : [(usual ?? 0) - 1, (usual ?? 0) + 1],
  };
}

/**
 * Which stretch each marker belongs to: the one that holds its day, also where they are not equally
 * long; one in a hole between two belongs to the nearer. One outside of the course is left out.
 */
export function placesOf<M extends ChartMarker>(
  markers: readonly M[],
  { stretches, times, clock, start, end }: Course,
): MarkerPlaces<M> {
  /** Each moment as the start of the stretch that holds it: `placeMarkers` then counts no units. */
  const holder = (time: number) => {
    if (time < start) return -Number.MAX_VALUE;
    if (time >= end) return Number.MAX_VALUE;
    return (
      stretches.find((one, index) => {
        const next = stretches[index + 1];
        return time >= one.start && time < one.end && !(next && time >= next.start);
      })?.start ?? time
    );
  };
  return placeMarkers(markers, times, { ...clock, read: (value) => holder(clock.read(value)) });
}

/** Whether a stretch has a share that says something. */
export const says = ({ share, verdict }: Read) => share !== null && verdict !== "few";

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

/** The room a figure takes across, and how far it stands from its mark, in px. */
export const FIGURE = 44;
export const OUT = 10;
/** Two figures no further apart than this in height stand beside one another, in px. */
const LEVEL = 20;

/** The widths of the plot a figure can wait for, in px; `RateMarks` has a class for each. */
export const FIGURE_TIERS = [0, 288, 448, 640, 832] as const;
/** The narrowest plot there is, about: a small phone's. */
const NARROWEST = 240;

/** A figure written into the plot. */
export type Figured = {
  one: Read;
  side: "above" | "below";
  /** The width from which on it shows, a place in `FIGURE_TIERS`. */
  tier: number;
  /** How far it may reach before and after its mark, as shares of the width. */
  free: readonly [before: number, after: number];
};

/** How far a figure stands aside from the middle of its mark in a plot `width` px wide, in px. */
export const asideOf = ([before, after]: Figured["free"], width: number): number =>
  Math.min(Math.max(0, FIGURE / 2 - before * width), after * width - FIGURE / 2);

/**
 * The figures written into the plot: of every run beyond chance the one furthest out, where neither
 * the line nor the ground of chance nor another figure is in its way. It stands aside where only one
 * of its sides is free. One that needs a wider plot shows from there on, one that never has room
 * does not: the readout says it.
 *
 * `up` places a share in the plot (0 at its foot, 1 at its head), which is `height` px high.
 */
export function figuresOf(
  stretches: readonly Read[],
  up: (share: number) => number,
  height: number,
): Figured[] {
  const placed: Figured[] = [];
  for (const side of ["above", "below"] as const) {
    const way = side === "above" ? 1 : -1;
    const out = (one: Read) => way * up(one.share!);
    /** How far out chance reaches at a stretch, on this side. */
    const edge = ({ room }: Read) =>
      room ? way * up(side === "above" ? room.high : room.low) : null;
    /** How far it is from a mark to what is in the way of its figure, on either side of it. */
    const freeOf = (one: Read): Figured["free"] => {
      const free: [number, number] = [one.x, 1 - one.x];
      const keep = (x: number) => {
        const after = x > one.x ? 1 : 0;
        free[after] = Math.min(free[after], Math.abs(x - one.x));
      };
      for (const other of stretches) {
        if (other === one || !says(other) || out(other) <= out(one)) continue;
        // The line climbs past this height only after the stretch before the higher one.
        const step = other.index < one.index ? 1 : -1;
        const before = stretches[other.index + step]!;
        if (before === one) free[step === 1 ? 0 : 1] = 0;
        else keep(before.x);
      }
      // Nor does it lie on the ground, which may reach further out beside it.
      const past = out(one) + OUT / height;
      for (const step of [-1, 1]) {
        for (let next = one.index + step; stretches[next]; next += step) {
          const [from, to] = [edge(stretches[next - step]!), edge(stretches[next]!)];
          if (to === null || to <= past) continue;
          const [a, b] = [stretches[next - step]!.x, stretches[next]!.x];
          keep(a + (from === null ? 0.5 : (past - from) / (to - from)) * (b - a));
          break;
        }
      }
      return free;
    };
    const own: Figured[] = [];
    const peaks = runsOf(stretches.filter(({ verdict }) => verdict === side))
      .map((run) => run.reduce((far, one) => (out(one) > out(far) ? one : far)))
      .sort((a, b) => out(b) - out(a));
    for (const one of peaks) {
      const free = freeOf(one);
      const has = (from: number, tier: number) => {
        const width = Math.max(from, NARROWEST);
        return (
          (free[0] + free[1]) * width >= FIGURE &&
          own.every(
            (other) =>
              other.tier > tier ||
              Math.abs(out(other.one) - out(one)) * height > LEVEL ||
              Math.abs(
                (other.one.x - one.x) * width + asideOf(other.free, width) - asideOf(free, width),
              ) >= FIGURE,
          )
        );
      };
      const tier = FIGURE_TIERS.findLastIndex((width, index) => !has(width, index)) + 1;
      if (tier < FIGURE_TIERS.length) own.push({ one, side, tier, free });
    }
    placed.push(...own);
  }
  return placed;
}

/**
 * Which first days are written under the plot from which width on: 0 at every width, 1 on a phone,
 * 2 on a narrow card, 3 where there is room for all. The stretches of `first` come first, in their
 * order: what happened in one, or the day beside it would be read as its chip's. The rest stand at
 * an even step.
 */
export function dateLevels(count: number, first: readonly number[] = []): number[] {
  const all = Array.from({ length: count }, (_, index) => index);
  // At most seven on a narrow card, four or five of those on a phone and three on the smallest.
  const medium = Math.ceil(count / 7);
  const phone = Math.ceil(count / 4 / medium) * medium;
  const levels = all.map(() => 3);
  const fill = (level: number, apart: number, step: number) => {
    for (const index of [...first, ...all.filter((one) => one % step === 0)])
      if (all.every((other) => levels[other]! > level || Math.abs(other - index) >= apart))
        levels[index] = Math.min(levels[index]!, level);
  };
  fill(0, count > 4 ? Math.ceil(count / 3.4) : 1, phone);
  fill(1, Math.ceil(count / 4.5), phone);
  fill(2, medium, medium);
  return levels;
}
