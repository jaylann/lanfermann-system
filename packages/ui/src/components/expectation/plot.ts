/**
 * Where an expectation is drawn: what has added up, day by day. A total grows evenly where nothing
 * changes, so the expected change is a straight line from the start to its size, and chance, which
 * moves a total by the root of its days, opens slowly from a point: the line walks out of it on the
 * day it could be told. On the last evening the height is the change itself.
 *
 * Places are shares of the plot, `y` downwards, as in `internal/chart/path.ts`. Pure, server-safe.
 */
import { linePath, type Point } from "@/internal/chart/path";
import { type UsualPoint, usualShape } from "@/internal/chart/usual";

import type { Day, Reading, Standing } from "./reading";

/** Points to draw the edge of chance from. Its bend is at the first days, where most of them are. */
const STEPS = Array.from({ length: 41 }, (_, index) => (index / 40) ** 2);

/** So far the ground runs out where it is only the least that chance does, in steps of its reach. */
const FADE = [1.4, 1.32, 1.24, 1.16, 1.08];

/** So wide chance still is, in expected changes, on a day whose change says nothing of the end. */
const EARLY = 1.6;

export type Plot = {
  /** Where the evening of a day stands. A day nobody counted takes no room: nothing adds up on it. */
  x: (n: number) => number;
  /** Where a total stands: a change times the share of its days. */
  y: (total: number) => number;
  /** Where the change by the evening of a day stands, added up. */
  at: (n: number, change: number) => Point;
  /** How far chance reaches from „as before“ to either side at a place across the plot. */
  edge: (x: number) => number;
  /** What chance allows, a closed shape in the box of `SIZE`. */
  ground: string;
  /** The same running out, from the widest in, where nobody knows how much further it goes. */
  fade: readonly string[];
  /** Whether the measured change is drawn on to the last day, as if it stayed as it is. */
  leads: boolean;
  /** Where days are left out that nobody counted: one place for all that follow each other. */
  cuts: readonly number[];
};

/**
 * `head` is how much of the plot stays free over what reaches highest: 1.06 is six hundredths. `height`
 * is the plot's, in px: the line of as before lies on one whole pixel of it, or it would be sharp in
 * one row of a list and a pale double line in the next.
 */
export function plotOf(reading: Reading, head: number, height: number): Plot {
  const { days, countedBy, counted, isKnown, isLeast, judgedFrom, now, stage, size } = reading;
  const x = (n: number) => countedBy(n) / counted;
  const reach = reachOf(reading, x);
  const widest = Math.max(...reach.map(({ y }) => y)) * (isLeast ? FADE[0]! : 1);
  // Before the first day that is judged nothing is said of the last one either.
  const leads =
    stage === "running" &&
    now !== null &&
    isKnown &&
    now.n >= judgedFrom &&
    now.edge < EARLY * size;
  const seen = days.flatMap(({ n, change }) => (change === null ? [] : [change * x(n)]));
  if (leads) seen.push(now.change);
  let high = Math.max(size, widest, ...seen) * head || 1;
  // Before anything is measured there is only the side that is hoped for.
  let low = !now ? 0 : Math.min(-widest, ...seen) * head;
  const wanted = high / (high - low);
  const zero = (Math.min(Math.round(wanted * height - 0.5), height - 1) + 0.5) / height;
  // Moved there by a little more room on one side, never by less.
  if (zero > wanted) high = (-low * zero) / (1 - zero);
  else low = high - high / zero;
  const y = (total: number) => (high - total) / (high - low);
  const edge = (share: number) => {
    if (reading.byRoot) return reach.at(-1)!.y * Math.sqrt(share);
    const next = Math.max(
      1,
      reach.findIndex((point) => point.x >= share),
    );
    const [from, to] = [reach[next - 1]!, reach[next]!];
    return from.y + ((share - from.x) / (to.x - from.x)) * (to.y - from.y);
  };
  const side = (sign: number): Point[] =>
    reach.map((point) => ({ x: point.x, y: y(sign * point.y) }));
  const shapeOf = (times: number) => {
    const foot = side(now ? -times : 0).toReversed();
    return `${linePath(side(times), "linear")}${linePath(foot, "linear").replace("M", "L")}Z`;
  };
  // Days that follow each other stand at one place. Only between two that were counted there is
  // something to cut apart.
  const missing = days.flatMap((day) => (day.missing ? [x(day.n)] : []));
  const cuts = [...new Set(missing)].filter((cut) => now && cut > 0 && cut < x(now.n));
  return {
    ...{ x, y, edge, leads, cuts },
    at: (n, change) => ({ x: x(n), y: y(change * x(n)) }),
    ground: shapeOf(1),
    fade: isLeast ? FADE.map(shapeOf) : [],
  };
}

/**
 * How far chance has moved the total by a place across the plot, from the start to the last day: along
 * the root of the days, or from evening to evening where it is given for each. Nothing where nobody
 * knows.
 */
function reachOf({ days, byRoot, isKnown, isLeast }: Reading, xOf: Plot["x"]): Point[] {
  if (!isKnown && !isLeast) return STEPS.map((x) => ({ x, y: 0 }));
  if (byRoot) return STEPS.map((x) => ({ x, y: days.at(-1)!.edge * Math.sqrt(x) }));
  const reach = [{ x: 0, y: 0 }];
  // A day nobody counted stands where the one before it does.
  for (const { n, edge } of days)
    if (xOf(n) > reach.at(-1)!.x) reach.push({ x: xOf(n), y: edge * xOf(n) });
  return reach;
}

const countedOf = ({ days }: Reading) =>
  days.filter((day): day is Day & { change: number } => day.change !== null);

/** The line through all days that were counted. */
export const lineOf = (reading: Reading, plot: Plot): string =>
  linePath([
    { x: 0, y: plot.y(0) },
    ...countedOf(reading).map(({ n, change }) => plot.at(n, change)),
  ]);

/**
 * What lies between the line and chance from the day on since which the change is beyond it (`since`).
 * What went out of chance before and came back into it told nothing, and stays plain.
 */
export function toldArea(reading: Reading, plot: Plot): string {
  const { now, since } = reading;
  if (since === null) return "";
  const isAgainst = now?.standing === "against";
  const usualAt = (x: number) => plot.y((isAgainst ? -1 : 1) * plot.edge(x));
  const shown = countedOf(reading);
  const points: UsualPoint[] = [
    { x: 0, y: plot.y(0), usual: plot.y(0) },
    ...shown.map(({ n, change }) => ({ ...plot.at(n, change), usual: usualAt(plot.x(n)) })),
  ];
  // The points count from the start, the days from the first one that was counted.
  const from = shown.findIndex(({ n }) => n === since) + 1;
  const { stretches } = usualShape(points, [
    { from, to: shown.length, direction: isAgainst ? "less" : "more" },
  ]);
  return stretches[0]?.area ?? "";
}

/**
 * The one day that is marked with a ring. While it is only possible (`within`), on the expected line: on
 * that evening it stands outside chance. Once the change itself does, on its own line, since when it does.
 */
export type Moment = { n: number; standing: Standing; at: Point };

export function momentOf(reading: Reading, plot: Plot): Moment | null {
  const { tells, now, since, outcome, days, size } = reading;
  if (now?.standing && since !== null)
    return { n: since, standing: now.standing, at: plot.at(since, days[since - 1]!.change!) };
  if (tells === null || outcome === "untold") return null;
  return { n: tells, standing: "within", at: plot.at(tells, size) };
}

/** Words one under the other, moved apart so that none stands on another: px from the plot's top. */
export function apart<Key extends string>(
  wanted: readonly { key: Key; at: number }[],
  height: number,
  line: number,
): Map<Key, number> {
  const down = wanted.toSorted((a, b) => a.at - b.at).map((one) => ({ ...one }));
  down.forEach((one, index) => {
    one.at = Math.max(one.at, index ? down[index - 1]!.at + line : line / 2);
  });
  for (let index = down.length - 1, foot = height; index >= 0; index--, foot -= line)
    down[index]!.at = Math.min(down[index]!.at, foot);
  return new Map(down.map(({ key, at }) => [key, Math.round(at)]));
}
