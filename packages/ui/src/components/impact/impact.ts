/**
 * What moved a figure, and what did not: the days of a figure against their usual level, and what
 * happened on them, read once for every drawing of it (`ImpactStairs`, `ImpactFan`).
 *
 * What an event brought is worked out from the days themselves, their values less what is usual, and
 * a day belongs to one event only. So the steps of a stair, the figures beside them and their sum are
 * the same numbers and add up. Which event moved the figure is the caller's to say; nothing here
 * judges it.
 *
 * Pure and server-safe.
 */

import type { IconSvgElement } from "@/components/icon/icon";
import { type WholeFrame, wholeFrame } from "@/internal/chart/frame";
import { known } from "@/internal/chart/scale";
import {
  type ChartClock,
  chartClock,
  pointTimes,
  type TimeInterval,
  type TimeValue,
} from "@/internal/chart/time";
import type { Direction } from "@/internal/chart/usual";

/** A day of the figure (or a week, a month: whatever stands between two of them). */
export type ImpactDay = {
  /** The day: `"2026-02-03"`, or any other moment on it. */
  at: TimeValue;
  /** What was counted. Null where nobody counted, never 0 for that. */
  value: number | null;
  /** What such a day usually brings. Null where nobody knows, as in a figure's first weeks. */
  usual: number | null;
};

/**
 * What came of an event. `moved`: more or less than chance explains. `chance`: no more than chance.
 * `shared`: something else happened on the same days, and what they brought stands with that.
 * `measuring`: too early to say. `unknown`: too little was counted to say.
 */
export type ImpactResult = "moved" | "chance" | "shared" | "measuring" | "unknown";

/** Something that was done or happened, and what came of it. */
export type ImpactEvent = {
  /**
   * What the page calls it, one of its own: what `active` names. Without one it is called by its place
   * in the list, `"0"` for the first.
   */
  key?: string;
  /** The day it happened. */
  at: TimeValue;
  /**
   * The first and the last day its effect is counted over, both included; each is its own day where
   * it is left out. What these days brought beyond their usual is what it brought, but for those that
   * belong to another one that moved the figure: a day counts for one event only.
   */
  from?: TimeValue;
  to?: TimeValue;
  /** What came of it. The caller says so: the same rule as everywhere else on the page. */
  result: ImpactResult;
  /**
   * What it was, whole („Regionalfernsehen: Ein Morgen in der Rösterei“). Left out where nobody
   * knows what moved the figure: it then says that nothing is noted, counts into the sum, and is no
   * event among those counted.
   */
  label?: string;
  /** Its short name, where a drawing writes it beside its mark („Regionalfernsehen“). */
  short?: string;
  /** What kind of thing it was („Presse“): the list of what moved nothing is grouped by it. */
  kind?: string;
  /** The kind's symbol. A question mark where nothing is noted, else a flag, without one. */
  icon?: IconSvgElement;
  /** Where more about it is: its name is a link there. */
  href?: string;
  /** What it brings is still growing: its line ends in dots, and its figure says „bisher“. */
  incomplete?: boolean;
  /**
   * It is a step with a name and part of the sum, and none of the events the answer counts („6 von 42
   * Ereignissen“): for one the page can name without showing it as an event of its own. Where nothing
   * came of it there is no step, and it is left out of the figure, as one without a `label` is: so the
   * events that are counted are those that are listed.
   */
  uncounted?: boolean;
};

/**
 * What is read in the figure: the caller's own objects. `key` is what `active` takes, in this figure or
 * in another one of the same events.
 */
export type ImpactActive = {
  key: string;
  event: ImpactEvent;
  /**
   * All that are read together, `event` the first of them: the mark of a day stands for everything
   * that happened on it.
   */
  events: readonly ImpactEvent[];
  /**
   * What reads it: the mouse, a finger or a pen (`touch`), or the keys. For a page that lights more than
   * the figure while the mouse passes over it, and leaves the rest alone for a finger, whose reading
   * stays until it presses somewhere else.
   */
  by: "mouse" | "touch" | "keys";
};

/** An event in its place among the days. */
export type PlacedEvent = {
  /** Its place in the caller's list. */
  key: number;
  /** What stays the same while others join the list before it: its own `key`, else what it was and when. */
  id: string;
  own: ImpactEvent;
  /** What came of it, as it can be drawn: a `moved` one without a day of its own is `shared`. */
  result: ImpactResult;
  /** Its own day's time, and that day's place; null outside the days there are. */
  time: number;
  on: number | null;
  /** Its first and its last day, as places among the days. */
  from: number;
  to: number;
  /** What it had brought by the end of each of its days, from 0 before the first. */
  sums: readonly number[];
  /** All of it. */
  amount: number;
};

export type Impact = {
  clock: ChartClock;
  frame: WholeFrame;
  /** What moved the figure, in the order of the days, and everything else. */
  moved: readonly PlacedEvent[];
  others: readonly PlacedEvent[];
  /** What stands beyond the usual at the end of each day, all that moved it so far. */
  sums: readonly number[];
  total: number;
  /** How many events there are, how many of them moved it, and how often nothing is noted. */
  events: number;
  told: number;
  unnoted: number;
};

/** What the page calls an event, as `active` has it: its key, else its place in the list. */
export const calledOf = ({ own, key }: Pick<PlacedEvent, "own" | "key">) => own.key ?? `${key}`;

export const directionOf = (amount: number): Direction => (amount < 0 ? "less" : "more");

/** The point whose time a moment lies in, or null. */
function pointAt({ spans }: WholeFrame, time: number): number | null {
  const index = spans.findIndex(([begin, end]) => time >= begin && time < end);
  return index === -1 ? null : index;
}

/** The points from one moment to another, cut to those there are; null where there is none. */
function pointsIn({ spans }: WholeFrame, from: number, to: number): [number, number] | null {
  const first = spans.findIndex(([, end]) => end > from);
  const last = spans.findLastIndex(([begin]) => begin <= to);
  return first === -1 || last < first ? null : [first, last];
}

/** Reads the days and what happened on them. `zone` is the reader's. */
export function readImpact(
  data: readonly ImpactDay[],
  events: readonly ImpactEvent[],
  { interval, zone }: { interval?: TimeInterval; zone?: string } = {},
): Impact {
  const moments = data.map(({ at }) => at);
  const clock = chartClock(moments, { interval, zone });
  const points = pointTimes(moments, clock, zone);
  const frame = wholeFrame(
    points.map(({ time }) => time),
    clock,
  );
  /** How far a day lies from its usual; nothing where one of the two is not known. */
  const beyond = points.map(({ index }) => {
    const { value, usual } = data[index]!;
    return known(value) && known(usual) ? value - usual : null;
  });
  const met = new Map<string, number>();
  const placed = events.flatMap((own, key): PlacedEvent[] => {
    const time = clock.read(own.at);
    if (!Number.isFinite(time)) return [];
    const called = own.key ?? `${time} ${own.label ?? ""}`;
    const before = met.get(called) ?? 0;
    met.set(called, before + 1);
    const id = before === 0 ? called : `${called} ${before}`;
    const begin = clock.read(own.from ?? own.at);
    const end = own.to === undefined ? Math.max(begin, time) : clock.read(own.to);
    const days = pointsIn(frame, Math.min(begin, end), Math.max(begin, end));
    const [from, to] = days ?? [0, -1];
    const on = pointAt(frame, time);
    return [{ ...added(from, to), key, id, own, time, on, result: own.result }];
  });

  /** The sums over a run of days; those that are `taken` bring nothing. */
  function added(
    from: number,
    to: number,
    taken?: ReadonlySet<number>,
  ): Pick<PlacedEvent, "from" | "to" | "sums" | "amount"> {
    const sums = [0];
    for (let day = from; day <= to; day++)
      sums.push(sums.at(-1)! + (taken?.has(day) ? 0 : (beyond[day] ?? 0)));
    return { from, to, sums, amount: sums.at(-1)! };
  }

  // Each day belongs to the first that has it, or the parts would come to more than their sum.
  let free = 0;
  const moved: PlacedEvent[] = [];
  const others = placed.filter(({ result }) => result !== "moved");
  for (const event of placed
    .filter(({ result }) => result === "moved")
    .toSorted((a, b) => a.from - b.from || a.to - b.to || a.key - b.key)) {
    const from = Math.max(event.from, free);
    if (from > event.to) {
      others.push({ ...event, result: event.from > event.to ? "unknown" : "shared" });
    } else if (beyond.slice(from, event.to + 1).every((off) => off === null)) {
      others.push({ ...event, result: "unknown" });
    } else {
      moved.push({ ...event, ...added(from, event.to) });
      free = event.to + 1;
    }
  }

  const own = new Set(
    moved.flatMap(({ from, to }) => Array.from({ length: to - from + 1 }, (_, day) => from + day)),
  );
  let total = 0;
  const sums = beyond.map((off, day) => (total += own.has(day) ? (off ?? 0) : 0));
  const counted = ({ own }: PlacedEvent) => own.label !== undefined && !own.uncounted;
  // Nobody knows of it, or it is no event of the page, and nothing came of it: there is nothing to say.
  const noted = others.filter(counted);
  const told = moved.filter(counted).length;
  return {
    ...{ clock, frame, moved, sums, total, told },
    // What a day of theirs brought that belongs to another is not their doing.
    others: noted
      .map((event) => ({ ...event, ...added(event.from, event.to, own) }))
      .toSorted((a, b) => a.time - b.time || a.key - b.key),
    events: told + noted.length,
    unnoted: moved.filter(({ own }) => own.label === undefined).length,
  };
}
