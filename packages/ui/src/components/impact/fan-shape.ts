/**
 * The places of an `ImpactFan`: every event from the same start, so that what stayed within chance
 * and what left it are read against each other.
 *
 * What chance allows a sum grows with the root of its days, as a random walk strays. The ground is
 * the narrowest one of that form that holds every line said to be no more than chance. So it can't
 * say another thing than the caller did, and nobody has to hand in a limit twice.
 *
 * Pure and server-safe.
 */

import { linePath } from "@/internal/chart/path";
import { betweenPath } from "@/internal/chart/way";
import { textWidth } from "@/internal/text-width";

import type { PlacedEvent } from "./impact";

/** The room the ground keeps around the lines in it. */
const ROOM = 1.04;

/** Where the edge of chance is drawn from: its bend is at the first days, where most of them are. */
const STEPS = Array.from({ length: 41 }, (_, step) => (step / 40) ** 2);

type Line = Pick<PlacedEvent, "sums">;

export type Fan = {
  /** How many days it spans: as many as the longest event has. */
  days: number;
  /** Where an amount stands, from 0 at the top to 1. */
  at: (amount: number) => number;
  /** The ground of chance; empty where no event is said to be chance. */
  ground: string;
  /** The line of an event, from the start they all share. */
  lineOf: (event: Line) => string;
  /** Where it ends, as shares of the drawing. */
  endOf: (event: Line) => { x: number; y: number };
};

const daysOf = ({ sums }: Line) => sums.length - 1;

export function fanOf(moved: readonly Line[], chance: readonly Line[]): Fan {
  // One by one, not spread into `Math.max`: they are as many as all days of all events.
  let [days, wide, low, high] = [1, 0, 0, 0];
  for (const event of [...moved, ...chance]) {
    days = Math.max(days, daysOf(event));
    for (const sum of event.sums) [low, high] = [Math.min(low, sum), Math.max(high, sum)];
  }
  for (const { sums } of chance)
    sums.forEach((sum, day) => {
      if (day > 0) wide = Math.max(wide, (ROOM * Math.abs(sum)) / Math.sqrt(day));
    });
  const most = wide * Math.sqrt(days);
  [low, high] = [Math.min(low, -most), Math.max(high, most)];
  if (low === high) [low, high] = [-1, 1];
  const at = (amount: number) => (high - amount) / (high - low);
  const edge = (side: 1 | -1) => STEPS.map((x) => ({ x, y: at(side * most * Math.sqrt(x)) }));
  return {
    ...{ days, at },
    ground: wide > 0 ? betweenPath(edge(1), edge(-1), "linear") : "",
    lineOf: ({ sums }) => linePath(sums.map((sum, day) => ({ x: day / days, y: at(sum) }))),
    endOf: (event) => ({ x: daysOf(event) / days, y: at(event.sums.at(-1)!) }),
  };
}

/** The most lines that end in a name: the others that moved it share one place among them. */
const NAMED = 9;

/** What stands at the ends of lines: an event, a count of those that share a place, or the usual. */
export type Row = {
  /** Its own among them, whatever the caller calls an event. */
  id: string;
  kind: "event" | "more" | "chance" | "usual";
  /** The event, or those that are counted. */
  events: readonly PlacedEvent[];
  /** Where the days of its line end, and how high, as shares of the drawing. */
  x: number;
  y: number;
};

/**
 * The rows at the ends of the lines, from the one that brought the most down. `moved` comes with the
 * one that moved it the most first. The usual has a row where no ground of chance lies around it.
 */
export function rowsOf(
  moved: readonly PlacedEvent[],
  chance: readonly PlacedEvent[],
  { days, at, endOf }: Fan,
): Row[] {
  const rest = moved.slice(NAMED);
  const mean = rest.reduce((sum, { amount }) => sum + amount, 0) / rest.length;
  const longest = rest.reduce((most, event) => Math.max(most, daysOf(event)), 0);
  const rows = moved.slice(0, NAMED).map((event): Row => ({
    id: `event ${event.id}`,
    kind: "event",
    events: [event],
    ...endOf(event),
  }));
  if (rest.length > 0)
    rows.push({ id: "more", kind: "more", events: rest, x: longest / days, y: at(mean) });
  if (chance.length > 0)
    rows.push({ id: "chance", kind: "chance", events: chance, x: 1, y: at(0) });
  else if (moved.length > 0) rows.push({ id: "usual", kind: "usual", events: [], x: 0, y: at(0) });
  return rows.toSorted((a, b) => a.y - b.y);
}

/** How much of a line the day after a name takes beyond its letters, in px. */
const GAP = 4;

/** On how many lines a name stands with its day behind it, `room` px wide and `size` px large. */
export function linesOf(name: string, day: string, size: number, room: number): number {
  let [lines, used] = [1, 0];
  const add = (own: number) => {
    const next = used === 0 ? own : used + textWidth(" ", size) + own;
    if (next <= room) {
      used = next;
      return;
    }
    // A word wider than the room begins a line of its own, and goes on in the next.
    lines += Math.ceil(own / room) - (used === 0 ? 1 : 0);
    used = own % room;
  };
  for (const word of name.split(" ")) add(textWidth(word, size));
  // The day is never broken.
  const last = GAP + textWidth(day, size);
  add(last);
  return lines;
}

/** As much of a name as two lines hold with its day: up to a whole word where one has the room. */
export function shortened(name: string, day: string, size: number, room: number): string {
  const fits = (own: string) => linesOf(own, day, size, room) <= 2;
  if (fits(name)) return name;
  const upTo = (parts: readonly string[], by: string) => {
    const cut = (count: number) =>
      `${parts
        .slice(0, count)
        .join(by)
        .replace(/[\s,;:.–-]+$/, "")}…`;
    let count = 0;
    while (count < parts.length && fits(cut(count + 1))) count += 1;
    return count === 0 ? undefined : cut(count);
  };
  return upTo(name.split(" "), " ") ?? upTo([...name], "") ?? "…";
}

/** How high the drawing is, in px, beside rows with words: a few lines need no hall. */
export const fanHeight = (moved: number): number =>
  moved === 0 ? STILL : Math.min(360, 180 + moved * 40);
/** Where nothing left the ground of chance. */
export const STILL = 150;

/** The rows of one width in their places, in px, and the room they take beyond the drawing. */
export type Places = { high: number; tops: readonly number[]; over: number; under: number };

/** The rows beside a drawing `high` px high, `apart` px from each other at the least. */
export function placed(rows: readonly Row[], high: number, apart: number): Places {
  const tops = spread(
    rows.map(({ y }) => y * high),
    apart,
  );
  return {
    ...{ high, tops },
    over: Math.max(0, Math.ceil(14 - (tops[0] ?? 14))),
    // Under the drawing stand its days already.
    under: Math.max(0, Math.ceil((tops.at(-1) ?? 0) + 14 - high - 24)),
  };
}

/**
 * Rows beside the ends of lines, in their order: each as near its own end as the room of `apart`
 * between two of them allows, so that rows pushed together give way to both sides alike.
 */
export function spread(ends: readonly number[], apart: number): number[] {
  // Without that room the question is which rising row of places is nearest to the ends: those that
  // would overtake each other share their mean.
  const groups: { sum: number; count: number }[] = [];
  ends.forEach((end, row) => {
    groups.push({ sum: end - row * apart, count: 1 });
    for (;;) {
      const [last, before] = [groups.at(-1)!, groups.at(-2)];
      if (!before || before.sum / before.count <= last.sum / last.count) break;
      groups.splice(-2, 2, { sum: before.sum + last.sum, count: before.count + last.count });
    }
  });
  return groups
    .flatMap(({ sum, count }) => Array.from({ length: count }, () => sum / count))
    .map((place, row) => place + row * apart);
}

/** How high a word on the line of the usual is with the room around it, in px, and how long at most. */
const WORD = { near: 3, far: 18, long: 60 } as const;
/** The narrowest a drawing is, in px. */
const NARROWEST = 236;

/**
 * Which side of the line of the usual, at its end, has room for its name in a drawing `high` px high:
 * where no other line runs, nor the way from its end on. Null where neither has.
 */
export function besideUsual(
  { at, days }: Fan,
  moved: readonly PlacedEvent[],
  high: number,
): "over" | "under" | null {
  const from = Math.floor((1 - WORD.long / NARROWEST) * days);
  const free = (side: 1 | -1) =>
    moved.every(({ sums, amount }) => {
      // How far each of its days there lies on that side of the usual, in px: it runs between them.
      const off = [...sums.slice(from), amount].map((sum) => side * (at(0) - at(sum)) * high);
      return off.every((far) => far < WORD.near) || off.every((far) => far > WORD.far);
    });
  return free(1) ? "over" : free(-1) ? "under" : null;
}

/** The days a line of `days` is marked at, after its start: a few even steps up to its end. */
export function marksOf(days: number): number[] {
  const step =
    [1, 2, 5, 7, 10, 14, 15, 30, 60, 90, 180].find(
      (one) => days % one === 0 && days / one <= 4 && days / one >= 2,
    ) ?? days;
  return Array.from({ length: Math.round(days / step) }, (_, mark) => (mark + 1) * step);
}

/** The least room between two marks, in px. */
const APART = 12;

/**
 * The same days, each with the width of the drawing from which on it stands clear of the others, in
 * px. The start and the last day are held inside; one half way stays longer than the rest.
 */
export function clearMarks(
  days: number,
  start: string,
  write: (day: number) => string,
): { day: number; from: number }[] {
  const wide = (words: string) => textWidth(words, 12);
  const all = marksOf(days);
  /** How wide the drawing has to be for these. */
  const needs = (marks: readonly number[]) => {
    let [least, before, reach] = [0, 0, wide(start)];
    for (const day of marks) {
      const own = wide(write(day));
      const half = day === days ? own : own / 2;
      least = Math.max(least, (reach + APART + half) / ((day - before) / days));
      [before, reach] = [day, half];
    }
    return Math.ceil(least);
  };
  const some = all.filter((day) => day === days || day * 2 === days);
  return all.map((day) => ({
    day,
    from: day === days ? 0 : some.includes(day) ? needs(some) : needs(all),
  }));
}
