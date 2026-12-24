/**
 * The value side of a chart: where a number stands on its axis, and which round numbers mark it.
 *
 * Every place is a share from 0 to 1, never a length: a chart draws its marks in a box whose
 * size it does not know (the server renders it, the window resizes it), so the share is what
 * stays true. Pure and server-safe.
 */

/** Whether there is a number at all: neither a gap (`null`) nor what is none (`NaN`). */
export const known = (value: number | null | undefined): value is number =>
  value != null && Number.isFinite(value);

/** The smallest and the largest of the numbers given, skipping gaps (`null`, `NaN`). */
export function extent(values: Iterable<number | null | undefined>): [number, number] | undefined {
  let min = Infinity;
  let max = -Infinity;
  for (const value of values) {
    if (!known(value)) continue;
    if (value < min) min = value;
    if (value > max) max = value;
  }
  return min <= max ? [min, max] : undefined;
}

/**
 * A round step for marking `span` with about `count` lines: 1, 2, 2.5 or 5 times a power of ten.
 * 2.5 keeps quarters (0, 250, 500, 750) where 2 would give five lines and 5 only three.
 *
 * With `integer` the values are counts, and a line between two whole numbers would mark what
 * nobody can count: the step is 1 at the least, and 2.5 only where it stays whole (25, 250).
 * Where it would not, the step goes on to 5, never down to 2, so the lines stay as few as asked.
 */
export function niceStep(
  span: number,
  count: number,
  { integer = false }: { integer?: boolean } = {},
): number {
  if (!(span > 0) || !(count > 0)) return 1;
  const raw = span / count;
  if (integer && raw <= 1) return 1;
  const power = 10 ** Math.floor(Math.log10(raw));
  const fraction = raw / power;
  const quarter = !integer || Number.isInteger(2.5 * power);
  const nice =
    fraction <= 1
      ? 1
      : fraction <= 2
        ? 2
        : fraction <= 2.5 && quarter
          ? 2.5
          : fraction <= 5
            ? 5
            : 10;
  return nice * power;
}

export type ValueAxis = {
  /** The range the axis covers, from its foot to its head: of ranks, the last place to the first. */
  domain: [number, number];
  /** The values of its lines, lowest first. */
  ticks: number[];
};

export type ValueAxisOptions = {
  /** About how many intervals between lines. Three or four read best; the result may differ by one. */
  count?: number;
  /**
   * Whether zero must stand on the axis. Bars and areas grow from zero, so for them it must; a
   * line may float, but a line of amounts that starts at zero tells the truth about their size.
   */
  zero?: boolean;
  /**
   * Whether the values are whole numbers (visitors, orders, requests): the lines then stand on
   * whole numbers only, one apart at the least. A top of 1 is marked 0 and 1, not in quarters.
   */
  integer?: boolean;
  /**
   * The distance between two lines, set by the caller instead of the round step chosen here:
   * the lines stand on its multiples, from the one at or below the lowest value to the one at
   * or above the highest. It wins over `count` and `integer`. A step that is not a positive
   * number, or one so fine that the axis would need more than `maxLines` lines, is ignored and
   * the round step chosen as without it: a slip of a decimal must not draw thousands of lines.
   */
  step?: number;
  /** The most lines a caller's `step` may give: the plot's height over `LINE_ROOM`. */
  maxLines?: number;
};

/** The most lines a caller's `step` may give an axis; a finer step is taken for a mistake. */
export const MAX_LINES = 20;

/** The least room between two lines of a value axis, in px: a label's line and a gap. */
export const LINE_ROOM = 24;

/** The most lines a plot of `height` px holds with `LINE_ROOM` between them. */
export function linesFor(height: number): number {
  return Math.min(MAX_LINES, Math.max(2, Math.floor(height / LINE_ROOM) + 1));
}

/** Whether `step` is a positive number at all. */
function positive(step: number | undefined): step is number {
  return step !== undefined && Number.isFinite(step) && step > 0;
}

/** Whether a caller's step marks `low` to `high` with one to `most` intervals. */
function usableStep(
  step: number | undefined,
  low: number,
  high: number,
  most: number,
): step is number {
  if (!positive(step)) return false;
  const intervals = Math.ceil(high / step - 1e-9) - Math.floor(low / step + 1e-9);
  // A step so small that the quotients overflow counts Infinity or NaN lines: false as well;
  // one so large that the top rounds to the floor counts none.
  return intervals >= 1 && intervals + 1 <= most;
}

/**
 * The axis for a set of values: round lines that enclose them all. The top line is at or above
 * the largest value, so nothing is drawn above the last line, and a line of equal values still
 * gets an axis of its own (around the value, or from zero to it).
 */
export function valueAxis(
  range: [number, number] | undefined,
  {
    count = 4,
    zero = true,
    integer = false,
    step: wanted,
    maxLines = MAX_LINES,
  }: ValueAxisOptions = {},
): ValueAxis {
  let [low, high] = range ?? [0, 1];
  if (zero) {
    low = Math.min(0, low);
    high = Math.max(0, high);
  }
  if (low === high) {
    // One value, or all the same: give it room, a caller's step of it where there is one. Zero
    // alone stands at the bottom of 0 to 1.
    const pad = positive(wanted) ? wanted : low === 0 ? 1 : Math.abs(low) * 0.5;
    if (zero && low >= 0) high = low + pad;
    else if (zero && high <= 0) low = high - pad;
    else {
      low -= pad;
      high += pad;
    }
  }
  const step = usableStep(wanted, low, high, maxLines)
    ? wanted
    : niceStep(high - low, count, { integer });
  const start = Math.floor(low / step + 1e-9) * step;
  const end = Math.ceil(high / step - 1e-9) * step;
  const ticks: number[] = [];
  // Counted, not added up, so 0.1 + 0.2 never drifts into the labels.
  const lines = Math.round((end - start) / step);
  for (let index = 0; index <= lines; index++) ticks.push(roundTo(start + index * step, step));
  return { domain: [start, end], ticks };
}

/** From this step on the lines of ranks stand on its multiples: 1, 5, 10, not 1, 6, 11. */
const ROUND_PLACES = 5;

/**
 * The axis for places in a ranking: the first place on top, its line in the place of a zero no
 * ranking has. Under it stand the round places people think in (1, 5, 10, 15), or, where the step
 * is under five, places counted from the first (1, 3, 5, 7). `zero: false` lets it float among the
 * values, never above the first place. The options are those of `valueAxis`; the lines stand on
 * whole places unless `integer` is off. A value under 1 is no place, but still enclosed.
 */
export function rankAxis(
  range: [number, number] | undefined,
  {
    count = 4,
    zero = true,
    integer = true,
    step: wanted,
    maxLines = MAX_LINES,
  }: ValueAxisOptions = {},
): ValueAxis {
  let [low, high] = range ?? [1, 2];
  if (zero) {
    low = Math.min(1, low);
    high = Math.max(1, high);
  }
  if (low === high) {
    const pad = positive(wanted) ? wanted : 1;
    low = low >= 1 ? Math.max(1, low - pad) : low - pad;
    high += pad;
  }
  /** The lines at a step: where they are counted from, and how many follow the first. */
  const linesAt = (step: number) => {
    const multiple = Math.floor(low / step + 1e-9) * step;
    const first = low >= 1 && multiple <= 1;
    const from = first && step < ROUND_PLACES ? 1 : multiple;
    return { step, first, from, intervals: Math.ceil((high - from) / step - 1e-9) };
  };
  const own = positive(wanted) ? linesAt(wanted) : undefined;
  // One so small that the quotients overflow counts no lines that could be drawn.
  const { step, first, from, intervals } =
    own && own.intervals >= 1 && own.intervals < maxLines
      ? own
      : linesAt(niceStep(high - low, count, { integer }));
  const ticks = Array.from({ length: intervals + 1 }, (_, index) =>
    first && index === 0 ? 1 : roundTo(from + index * step, step),
  );
  return { domain: [ticks.at(-1)!, ticks[0]!], ticks };
}

/** `value` without the float noise of a step: 0.30000000000000004 becomes 0.3. */
function roundTo(value: number, step: number) {
  const places = Math.max(0, -Math.floor(Math.log10(step)) + 2);
  return Number(value.toFixed(Math.min(places, 12)));
}

/** Where `value` stands on `domain`, from 0 (its start) to 1 (its end); either may be the larger. */
export function share(value: number, [start, end]: readonly [number, number]): number {
  return end === start ? 0 : (value - start) / (end - start);
}

/**
 * Bands for categories along an axis, as shares: where each band starts and how wide it is.
 * `gap` is the share of a band's step left empty between two bands, half of it at either end.
 */
export function bands(count: number, gap = 0.3): { start: number; width: number }[] {
  if (count <= 0) return [];
  const step = 1 / count;
  const width = step * (1 - gap);
  return Array.from({ length: count }, (_, index) => ({
    start: index * step + (step - width) / 2,
    width,
  }));
}

/**
 * The index of the place nearest to `at` among `places`, which are sorted shares. A binary
 * search: a pointer moving over a year of days asks this on every frame.
 */
export function nearest(places: readonly number[], at: number): number {
  if (places.length === 0) return -1;
  let low = 0;
  let high = places.length - 1;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (places[middle]! <= at) low = middle;
    else high = middle;
  }
  return Math.abs(places[high]! - at) < Math.abs(places[low]! - at) ? high : low;
}
