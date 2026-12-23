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

export type SpikeAxis = ValueAxis & { bend?: Bend };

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

/** How far over the rest a value still stands under the bend, so that the line passes it steeply. */
const CLOSE = 1.5;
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
 * The axis for `values`, or undefined where there is none of its own to make: without a value, or
 * with one below zero. It has few numbers, since the usual level is what the line is held
 * against: nought, a round one, and over a bend the spike's own.
 *
 * `held` are the values that have a usual, and those levels. A week held against its usual is what
 * the line is about, so it has to be far out before the axis gives way for it, while the weeks of a
 * start, which nothing can be held against, never press them flat.
 */
export function spikeAxis(
  values: readonly number[],
  held: readonly number[],
  { integer = false }: { integer?: boolean } = {},
): SpikeAxis | undefined {
  const all = extent([...values, ...held]);
  if (!all || all[0] < 0) return undefined;
  const top = all[1];
  // What brought nothing is a line on nought, and no other number means anything there.
  if (top === 0) return { domain: [0, 1], ticks: [0] };
  const calm = calmTop(held.length > 0 ? held : values);
  const even = calm * NEAR >= top;
  // A little room over the rest, so that its highest week ends clear of the bend.
  const most = even
    ? top
    : Math.max(...values.filter((value) => value <= calm * CLOSE), calm) * OVER;
  // Clear of the bend too, or its number stands beside the sign that the scale changes.
  const line = roundUnder(most * 0.85);
  const ticks = [0, integer ? Math.max(1, line) : line].filter((tick) => tick <= most);
  return even
    ? { domain: [0, top * HEAD], ticks }
    : { domain: [0, top], ticks: [...ticks, top], bend: { value: most, at: BEND } };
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
