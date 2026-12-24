/**
 * The outline of a year as a stair (`ImpactStairs`): a tread where all was as usual, and a step where
 * something moved the figure, as high as what it brought.
 *
 * A step is one sweep and not the ups and downs of its days: what is read is where it leads. Its
 * middle lies where half of it was there, so what came in a rush is steep at once and what trickled
 * in leans. It leaves its tread and meets the next one level, without a kink.
 *
 * Places are shares, as in `internal/chart/path.ts`. Pure and server-safe.
 */

import { fixed, type Point } from "@/internal/chart/path";

import type { PlacedEvent } from "./impact";

const at = ({ x, y }: Point) => `${fixed(x)},${fixed(y)}`;

/**
 * How high a stair stands at the end of each day, from what stands beyond the usual by then: a share
 * of the plot, 0 at the top. `level` is the height of the usual itself; `hangs` says that most of the
 * stair lies under it. Where nothing moved the figure, all of it is one line.
 */
export function levelsOf(sums: readonly number[]) {
  const [low, high] = [Math.min(0, ...sums), Math.max(0, ...sums)];
  const height = (sum: number) => (high === low ? 0 : (high - sum) / (high - low));
  return { heights: sums.map(height), level: height(0), hangs: -low > high, dips: low < 0 };
}

/** The curve of a step: from the level it found to the one it reached, as shares of the plot. */
export type Curve = {
  /** Where it begins and ends, and where both of its handles stand. */
  start: number;
  x: number;
  handle: number;
  found: number;
  foot: number;
};

export type Step = Curve & {
  key: number;
  /** Its line, and the shape between it and the level it began on. */
  line: string;
  body: string;
};

/**
 * A step narrower than this is upright, as a share of the plot: of what came on one or two days of a
 * year. Leaning, it would run beside the line of its chip a few pixels off, as if drawn twice.
 */
const UPRIGHT = 0.006;

/** How near the ends of a step its middle may lie: nearer, and the sweep would bend back. */
const EDGE = 0.18;

/** One step over a run of points, from the first to the last of them. */
export function sweep(run: readonly Point[]): Curve {
  const [a, b] = [run[0]!, run.at(-1)!];
  const width = b.x - a.x;
  if (width < UPRIGHT) return { start: b.x, x: b.x, handle: b.x, found: a.y, foot: b.y };
  const half = (a.y + b.y) / 2;
  const up = b.y < a.y;
  const day = run.findIndex(({ y }, i) => i > 0 && (up ? y <= half : y >= half));
  let middle = 0.5;
  if (day > 0) {
    const [before, after] = [run[day - 1]!, run[day]!];
    const share = after.y === before.y ? 1 : (half - before.y) / (after.y - before.y);
    middle = (before.x + (after.x - before.x) * share - a.x) / width;
  }
  // The middle of a cubic lies at (a + 3 p + 3 q + b) / 8: with both handles in one place, there.
  const held = Math.min(1 - EDGE, Math.max(EDGE, middle));
  const handle = a.x + width * (0.5 + (8 * held - 4) / 6);
  return { start: a.x, x: b.x, handle, found: a.y, foot: b.y };
}

/** How high a step stands at a place across the plot: level before it and after it. */
export function curveAt({ start, x, handle, found, foot }: Curve, place: number): number {
  if (place <= start) return found;
  if (place >= x) return foot;
  // It runs forward only, so the point of the curve that lies there is found by halving.
  let [low, high] = [0, 1];
  for (let turn = 0; turn < 18; turn++) {
    const t = (low + high) / 2;
    const at = start * (1 - t) ** 3 + 3 * handle * t * (1 - t) + x * t ** 3;
    if (at < place) low = t;
    else high = t;
  }
  return found + (foot - found) * low * low * (3 - 2 * low);
}

/**
 * The steps and the treads of a stair. `heights` is where it stands at the end of each day, from 0 at
 * the top to 1; `level` is the height of the usual, whose own line lies there already.
 */
export function stairs(
  xs: readonly number[],
  heights: readonly number[],
  events: readonly Pick<PlacedEvent, "key" | "from" | "to">[],
  level: number,
): { steps: Step[]; treads: string } {
  const points = heights.map((y, day) => ({ x: xs[day]!, y }));
  // The stair begins and ends with the plot, half a day before its first point and after its last.
  const first = { x: 0, y: level };
  const before = (day: number): Point => points[day - 1] ?? first;
  const steps = events.map(({ key, from, to }) => {
    const curve = sweep([before(from), ...points.slice(from, to + 1)]);
    const { start, x, handle, found, foot } = curve;
    const handles = `${at({ x: handle, y: found })} ${at({ x: handle, y: foot })}`;
    const line = `M${at({ x: start, y: found })}C${handles} ${at({ x, y: foot })}`;
    return { ...curve, key, line, body: `${line}V${fixed(found)}Z` };
  });
  let treads = "";
  const tread = (from: Point, x: number) => {
    if (Math.abs(from.y - level) > 1e-4 && x > from.x) treads += `M${at(from)}H${fixed(x)}`;
  };
  let end = first;
  for (const [i, { to }] of events.entries()) {
    tread(end, steps[i]!.start);
    end = points[to]!;
  }
  tread(end, 1);
  return { steps, treads };
}
