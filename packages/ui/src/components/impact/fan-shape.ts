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

import { fixed, linePath } from "@/internal/chart/path";

import type { PlacedEvent } from "./impact";

/** The room the ground keeps around the lines in it. */
const ROOM = 1.04;

export type Fan = {
  /** How many days it spans: as many as the longest event has. */
  days: number;
  /** Where an amount stands, from 0 at the top to 1. */
  at: (amount: number) => number;
  /** The ground of chance; empty where no event is said to be chance. */
  ground: string;
  /** The line of an event, from the start they all share. */
  lineOf: (event: Pick<PlacedEvent, "sums">) => string;
};

export function fanOf(
  moved: readonly Pick<PlacedEvent, "sums">[],
  chance: readonly Pick<PlacedEvent, "sums">[],
): Fan {
  const all = [...moved, ...chance];
  const days = Math.max(1, ...all.map(({ sums }) => sums.length - 1));
  const wide =
    ROOM *
    Math.max(
      0,
      ...chance.flatMap(({ sums }) =>
        sums.map((sum, day) => (day === 0 ? 0 : Math.abs(sum) / Math.sqrt(day))),
      ),
    );
  const most = wide * Math.sqrt(days);
  const ends = all.flatMap(({ sums }) => sums);
  let [low, high] = [Math.min(-most, 0, ...ends), Math.max(most, 0, ...ends)];
  if (low === high) [low, high] = [-1, 1];
  const at = (amount: number) => (high - amount) / (high - low);
  const edge = (side: 1 | -1) =>
    Array.from({ length: 57 }, (_, step) => {
      const x = step / 56;
      return `${fixed(x)},${fixed(at(side * wide * Math.sqrt(x * days)))}`;
    });
  return {
    ...{ days, at },
    ground: wide > 0 ? `M${edge(1).join("L")}L${edge(-1).toReversed().join("L")}Z` : "",
    lineOf: ({ sums }) => linePath(sums.map((sum, day) => ({ x: day / days, y: at(sum) }))),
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

/** The days a line of `days` is marked at, after its start: a few even steps up to its end. */
export function marksOf(days: number): number[] {
  const step =
    [1, 2, 5, 7, 10, 14, 15, 30, 60, 90, 180].find(
      (one) => days % one === 0 && days / one <= 4 && days / one >= 2,
    ) ?? days;
  return Array.from({ length: Math.round(days / step) }, (_, mark) => (mark + 1) * step);
}
