/**
 * The axis of a line that is read against its usual level (`usual` of a time chart's series), and
 * how it takes a spike: a first week ten times the rest would press every other week flat.
 *
 * Up to its bend the axis is even. Over it, it gives way, so the spike stands there whole, its tip
 * at the head with its own number, and the other weeks keep their shape. Only the points are placed
 * by it: the curve through them stays one smooth curve, and is cut with two small strokes where it
 * passes the bend (`cutsOf`), the sign that the scale is another one from there on.
 *
 * Pure and server-safe.
 */

import { type Curve, type MaybePoint, runs, slopesOf } from "./path";
import { extent, share, type ValueAxis } from "./scale";

/** Where the axis gives way: at this value, which stands at this share of the height. */
export type Bend = { value: number; at: number };

export type SpikeAxis = ValueAxis & {
  bend?: Bend;
  /**
   * It is the axis of a line held against its usual level: its numbers have a short line each beside
   * the plot and none across it but the foot's, which would lie on that level.
   */
  marked?: true;
};

/** Where the bend stands, as a share of the height. */
const BEND = 0.72;
/** How many times the next one a value has to be, to be a spike and not a good week. */
const FAR = 4;
/** The most of the values that may be spikes: more of them are what the line is about. */
const FEW = 0.08;
/** How many times the rest a value may be before the axis gives way: up to twice it is worth the room. */
const NEAR = 2;

/** Where `value` stands on an axis, from 0 at its foot to 1 at its head. */
export function placeOn({ domain, bend }: Pick<SpikeAxis, "domain" | "bend">, value: number) {
  if (!bend) return share(value, domain);
  const [foot, head] = domain;
  return value <= bend.value
    ? share(value, [foot, bend.value]) * bend.at
    : bend.at + share(value, [bend.value, head]) * (1 - bend.at);
}

/**
 * How high a line may stand at most before and after it passes the bend, as shares of it: the cut is
 * read where the line falls or rises steeply, not on a piece that runs beside the bend.
 */
const [UNDER, ABOVE] = [0.68, 1.4];
/**
 * How far the bend may be raised for that, in times of the rest: a little where something stood out,
 * whose shape needs the height, and far where nothing did, which is a quiet line at any height.
 */
const [NEARBY, QUIET] = [1.6, 5];
/** The room over the highest value, as a share of it: under the bend, and under the plot's head. */
const OVER = 1.06;
const HEAD = 1.12;

/** The highest of `values` that is no spike. */
function calmTop(values: readonly number[]): number {
  const sorted = values.toSorted((a, b) => b - a);
  let calm = sorted[0] ?? 0;
  for (let index = 0; index < Math.max(1, Math.floor(values.length * FEW)); index++) {
    const next = sorted[index + 1];
    if (next === undefined || next <= 0) break;
    if (sorted[index]! / next >= FAR) calm = next;
  }
  return calm;
}

/** The highest of 1, 2 and 5 of a power of ten that is not over `most`. */
function roundUnder(most: number): number {
  const power = 10 ** Math.floor(Math.log10(most));
  const times = [5, 2, 1].find((each) => each * power <= most * (1 + 1e-9)) ?? 1;
  return Number((times * power).toPrecision(1));
}

/**
 * The value the axis of `line` gives way at: right over `calm`, the highest of the rest, or as little
 * higher as it takes for the line to pass it steeply, if that is near enough. Else the best of these.
 */
function bendOf(line: readonly (number | null)[], calm: number, quiet: boolean): number {
  // How steeply the line passes a bend where it does so the least: 1 and more is steep.
  const steepness = (bend: number) =>
    Math.min(
      ...line.slice(1).map((b, index) => {
        const a = line[index]!;
        if (a === null || b === null || a > bend === b > bend) return Infinity;
        return Math.min((bend * UNDER) / Math.min(a, b), Math.max(a, b) / (bend * ABOVE));
      }),
    );
  const over = [...new Set(line)]
    .filter((value) => value !== null && value > calm)
    .toSorted((a, b) => a! - b!) as number[];
  // With each of the higher values as the highest under it, where the next one leaves the room.
  const raised = over
    .map((value) => value / UNDER)
    .filter(
      (bend, index) => bend < (over[index + 1] ?? 0) && bend <= calm * (quiet ? QUIET : NEARBY),
    );
  const bends = [calm * OVER, ...raised];
  const steep = bends.map(steepness);
  const good = steep.findIndex((each) => each >= 1 - 1e-9);
  return bends[good === -1 ? steep.indexOf(Math.max(...steep)) : good]!;
}

/**
 * The axis for the values of a `line` in their order (null where there is none), or undefined where
 * there is none of its own to make: without a value, or with one below zero. It has few numbers,
 * since the usual level is what the line is held against: nought, a round one, and over a bend the
 * spike's own.
 *
 * `held` are the values that have a usual, and those levels. A week held against its usual is what
 * the line is about, so it has to be far out before the axis gives way for it, while the weeks of a
 * start, which nothing can be held against, never press them flat.
 */
export function spikeAxis(
  line: readonly (number | null)[],
  held: readonly number[],
  {
    others = [],
    quiet = false,
    integer = false,
  }: {
    /** What is drawn beside the line and has to find its place too: a target, a period before. */
    others?: readonly number[];
    /** Nothing in it stood out. */
    quiet?: boolean;
    integer?: boolean;
  } = {},
): SpikeAxis | undefined {
  const values = [...line.filter((value) => value !== null), ...others];
  const all = extent([...values, ...held]);
  if (!all || all[0] < 0) return undefined;
  const top = all[1];
  // What brought nothing is a line on nought, and no other number means anything there.
  if (top === 0) return { domain: [0, 1], ticks: [0], marked: true };
  // Something that has died since its start is held against nought, which no axis can be made for.
  const calm = calmTop(held) || calmTop(values);
  const even = calm * NEAR >= top;
  const most = even ? top : bendOf(line, calm, quiet);
  // Clear of the bend too, or its number stands beside the sign that the scale changes.
  const round = roundUnder(most * 0.85);
  const ticks = [0, integer ? Math.max(1, round) : round].filter((tick) => tick <= most);
  return even
    ? { domain: [0, top * HEAD], ticks, marked: true }
    : { domain: [0, top], ticks: [...ticks, top], bend: { value: most, at: BEND }, marked: true };
}

/** Where a line is cut, as a share across the plot, and how steeply it rises there, in shares. */
export type Cut = { x: number; slope: number };

/** Where a line passes the height `at` (a share of the plot from its foot). */
export function cutsOf(points: readonly MaybePoint[], at: number, curve: Curve): Cut[] {
  return runs(points).flatMap((run) => {
    const slopes = curve === "smooth" ? slopesOf(run) : undefined;
    return run.slice(0, -1).flatMap((a, index) => {
      const b = run[index + 1]!;
      const [from, to] = [1 - a.y - at, 1 - b.y - at];
      if (from * to >= 0) return [];
      const third = (b.x - a.x) / 3;
      const out = slopes ? from - third * slopes[index]! : from + (to - from) / 3;
      const into = slopes ? to + third * slopes[index + 1]! : to - (to - from) / 3;
      const over = (t: number) =>
        (1 - t) ** 3 * from +
        3 * (1 - t) ** 2 * t * out +
        3 * (1 - t) * t ** 2 * into +
        t ** 3 * to;
      let [low, high] = [0, 1];
      for (let turn = 0; turn < 24; turn++) {
        const middle = (low + high) / 2;
        if (over(middle) * from > 0) low = middle;
        else high = middle;
      }
      const near = 0.01;
      const steep = (over(low + near) - over(low - near)) / (2 * near * (b.x - a.x));
      return [{ x: a.x + (b.x - a.x) * low, slope: steep }];
    });
  });
}
