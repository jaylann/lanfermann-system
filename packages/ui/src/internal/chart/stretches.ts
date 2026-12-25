/**
 * The stretches of time something was unusual in (`TimeSeriesChartGroup`): where they stand among
 * the points, how their days are written, and how much of a line lies beyond its usual level in one.
 *
 * Which points are unusual is the caller's to say; nothing here judges it. Pure and server-safe.
 */

import type { IconSvgElement } from "@/components/icon/icon";
import { dateFormatter } from "@/lib/format";

import { wholeFrame } from "./frame";
import { stretchEnd } from "./markers";
import { type ChartClock, type TimeValue, unitStart } from "./time";
import type { Stretch } from "./usual";

/** A stretch of time in which something was unusual, as a caller names it. */
export type ChartStretch = {
  /** Its first and its last day, both included, in the forms `x` takes. */
  from: TimeValue;
  to: TimeValue;
  /**
   * What happened then, worded for the reader („Bericht im Heft eines Vereins“). Written whole in the
   * list under the charts, never cut. Left out, the list says that nothing is noted: a stretch nobody
   * can explain is a finding too, and is not to be hidden.
   */
  label?: string;
  /** The kind's symbol, on its chip over the plots and in the list; a question mark without it. */
  icon?: IconSvgElement;
  /** Where more about it is: its words in the list are a link there. */
  href?: string;
};

/** A stretch's first and last day as `read` reads them, the earlier one first; `NaN` for what is none. */
export function daysOf(
  { from, to }: Pick<ChartStretch, "from" | "to">,
  { read }: Pick<ChartClock, "read">,
): readonly [first: number, last: number] {
  const days = [read(from), read(to)];
  return [Math.min(...days), Math.max(...days)];
}

/** A stretch among the points of a chart. */
export type PlacedStretch = {
  /** Its place in the list. */
  index: number;
  /** Its first and its last point; the first lies after the last where no point stands for its days. */
  from: number;
  to: number;
  /** Its edges across the plot. */
  start: number;
  end: number;
};

/**
 * The stretches that lie in the range of the points at `times`, from left to right, each as wide as
 * the points its days are in. Two that share a point (one ends on the Wednesday of a week, the next
 * begins on its Thursday) meet at the day the second one begins on.
 */
export function placeStretches(
  stretches: readonly Pick<ChartStretch, "from" | "to">[],
  times: readonly number[],
  clock: ChartClock,
): PlacedStretch[] {
  if (stretches.length === 0) return [];
  const { spans, start: begin, end, at } = wholeFrame(times, clock);
  const placed = stretches
    .map((stretch, index) => {
      const [from, to] = daysOf(stretch, clock);
      if (!Number.isFinite(from)) return { index, first: Number.NaN, last: Number.NaN };
      // Whole days, also where the points are hours: the last one has 24 of them.
      const first = unitStart(from, "day", clock.zone);
      return { index, first, last: stretchEnd(to, "day", 1, clock.zone) };
    })
    .filter(({ first, last }) => first < end && last > begin)
    .toSorted((a, b) => a.first - b.first || a.index - b.index)
    .map(({ index, first, last }) => {
      const from = spans.findIndex(([, after]) => after > first);
      const to = spans.findLastIndex(([before]) => before < last);
      const [left, right] = from <= to ? [spans[from]![0], spans[to]![1]] : [first, last];
      return { index, from, to, start: at(left), end: at(right), day: at(first) };
    });
  return placed.map(({ day, ...stretch }, order) => {
    const [before, after] = [placed[order - 1], placed[order + 1]];
    const start =
      before && before.to >= stretch.from ? Math.max(stretch.start, day) : stretch.start;
    const end = after && stretch.to >= after.from ? Math.min(stretch.end, after.day) : stretch.end;
    return { ...stretch, start, end: Math.max(start, end) };
  });
}

/**
 * The stretch the point at `index` lies in. Of two that share it, it is the one at `x` (a share of the
 * plot), as they are drawn; without a place, for the keyboard, the one with the fewest points, which
 * may be reached at no other.
 */
export function stretchAt<S extends PlacedStretch>(
  placed: readonly S[],
  index: number,
  x?: number,
): S | undefined {
  const sharing = placed.filter(({ from, to }) => from <= index && index <= to);
  const under =
    x === undefined || sharing.length < 2
      ? undefined
      : sharing.find(({ start, end }) => start <= x && x <= end);
  return under ?? sharing.toSorted((a, b) => a.to - a.from - (b.to - b.from))[0];
}

/** What a point is held against: null where nobody measured, or knows what is usual. */
export type HeldPoint = { value: number | null; usual: number | null; unusual: boolean };

/** Whether a point has both: a value, and somebody who knows what is usual there. */
export const isCompared = ({ value, usual }: HeldPoint): boolean =>
  value !== null && usual !== null;

/** How far a point the caller calls unusual lies from its usual; nothing where it is not known. */
export const beyondAt = (point: HeldPoint | undefined): number =>
  point?.unusual && point.value !== null && point.usual !== null ? point.value - point.usual : 0;

/** The runs of unusual points, each on one side of the usual level: what a line is coloured over. */
export function unusualRuns(points: readonly HeldPoint[]): Stretch[] {
  const runs: Stretch[] = [];
  points.forEach((point, index) => {
    const off = beyondAt(point);
    if (off === 0) return;
    const direction = off > 0 ? "more" : "less";
    const last = runs.at(-1);
    if (last?.to === index - 1 && last.direction === direction) last.to = index;
    else runs.push({ from: index, to: index, direction });
  });
  return runs;
}

/**
 * How much a line lies beyond its usual level from one point to another, over the points that are
 * unusual: null where none is, and undefined where there is nothing to hold against anything.
 *
 * It is what they came to less what is usual for them, each as it is `written`: 520 against a usual
 * 127.6 is 392, since 520 and 128 are what a reader sees of them.
 */
export function beyondUsual(
  points: readonly HeldPoint[],
  from: number,
  to: number,
  written: (value: number) => number = (value) => value,
): { sum: number } | null | undefined {
  const inside = points.slice(from, to + 1);
  if (!inside.some(({ value, usual }) => value !== null && usual !== null)) return undefined;
  const parts = inside.filter((point) => beyondAt(point) !== 0);
  if (parts.length === 0) return null;
  const all = (of: (point: HeldPoint) => number | null) =>
    written(parts.reduce((sum, point) => sum + of(point)!, 0));
  return { sum: all(({ value }) => value) - all(({ usual }) => usual) };
}

/**
 * The days of a stretch in words, „4. bis 19. März“, „15. Dez. bis 3. Jan.“: the month once where
 * both share it. Written with the language's own order, and `until` („bis“) for its dash.
 */
export function daysText(
  from: number,
  to: number,
  {
    locale,
    zone,
    until,
    withYear,
  }: { locale: string; zone?: string; until: string; withYear?: boolean },
): string {
  const format = dateFormatter(locale, {
    day: "numeric",
    month: "short",
    ...(withYear && { year: "numeric" }),
    timeZone: zone,
  });
  const [first, last] = [new Date(from), new Date(to)];
  if (unitStart(from, "month", zone) !== unitStart(to, "month", zone))
    return `${format.format(first)} ${until} ${format.format(last)}`;
  return format
    .formatRangeToParts(first, last)
    .map(({ type, source, value }) =>
      type === "literal" && source === "shared"
        ? value.replace(/\s*[-–—]\s*/, ` ${until} `)
        : value,
    )
    .join("");
}
