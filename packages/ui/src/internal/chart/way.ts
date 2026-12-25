/**
 * The way to an aim: where a time chart's one line goes from here, how far from its target that
 * leaves it, and what one more step would change (`ahead`, `lift`, `passing` and `distance` of a
 * `TimeSeriesChart`).
 *
 * Nothing here works out a forecast: the estimate, its range and the level without a rise are the
 * caller's own fields. What this file adds is where they stand, and where the words beside the plot
 * have their room.
 *
 * Pure and server-safe.
 */

import { lineCount, textWidth } from "@/internal/text-width";

import { type Curve, linePath, type MaybePoint, type Point } from "./path";
import type { Direction, Stretch } from "./usual";

/** What a row says of the way, as the chart reads it: null where it says nothing. */
export type WayRow = {
  /** Measured. */
  value: number | null;
  /** Estimated, on the days after the last measured one. */
  ahead: number | null;
  low: number | null;
  high: number | null;
  /** The estimate with the picked step, where the caller knows it day by day. */
  next: number | null;
  /** The level without the rise that will pass. */
  without: number | null;
  /** On the days ahead: the estimate with what is left of that rise by then. */
  risen: number | null;
};

export type Way = {
  rows: readonly WayRow[];
  /** The last measured row, and its value. */
  today: number;
  now: number;
  /**
   * Where the estimate sets off from today: from what was measured, or from the level without a rise
   * that is still in it, where the estimate is that level's.
   */
  sets: number;
  /** The last row that has an estimate, or today's; and what it comes to, null while nobody can say. */
  last: number;
  end: number | null;
  /** Between which two values that may lie, the lower first. */
  range: readonly [number, number] | null;
  target: number | null;
  /** Which side of the target is good: of places in a ranking the smaller number, `less`. */
  side: Direction;
  /** Its values are places in a ranking: the line climbs to a smaller number (`gainOf`). */
  ranks: boolean;
  /** How far the picked step moves the end on the value axis; null while none is. */
  lift: number | null;
  /** The runs of rows that stand on a level they will go back to. */
  passing: readonly Stretch[];
  /** How far the last of them moves today's value; null where it is over. */
  extra: number | null;
  /** The last row ahead that has something left of that rise; null where the rows say none has. */
  passes: number | null;
  /** The row from which on it stays at the target, by its numbers (`reachedOf`); null where it does not. */
  reached: number | null;
};

/** Whether a row stands on another level than its own value. */
export const apart = (
  row: WayRow | undefined,
): row is WayRow & Record<"value" | "without", number> =>
  row !== undefined && row.value !== null && row.without !== null && row.value !== row.without;

/** Between which two values a row's estimate may lie, the lower first; null without both. */
export const rangeOf = ({ low, high }: WayRow): readonly [number, number] | null =>
  low === null || high === null ? null : [Math.min(low, high), Math.max(low, high)];

/** Whether something of the rise is left on a row ahead. */
export const risenAt = (
  row: WayRow | undefined,
): row is WayRow & Record<"ahead" | "risen", number> =>
  row !== undefined && row.ahead !== null && row.risen !== null && row.ahead !== row.risen;

/**
 * A difference as the line goes: more than 0 where it goes up. Of places that is towards a smaller
 * number, so a climb from 5 to 3 is one of 2.
 */
export const gainOf = ({ ranks }: Pick<Way, "ranks">, difference: number): number =>
  // Never minus nought.
  ranks ? 0 - difference : difference;

/** Everything the way says, from the chart's rows in their order; undefined without a value. */
export function readWay(
  given: readonly WayRow[],
  {
    target,
    side,
    lift,
    ranks = false,
  }: {
    target?: number;
    side: Direction;
    /** What the picked step adds by the end; of `ranks`, how many places it climbs. */
    lift?: number | null;
    ranks?: boolean;
  },
): Way | undefined {
  // A day without a level of its own stands on it: a rise sets off from the day before it.
  const rows = given.map((row, index) =>
    row.without === null && (apart(given[index - 1]) || apart(given[index + 1]))
      ? { ...row, without: row.value }
      : row,
  );
  const today = rows.findLastIndex(({ value }) => value !== null);
  if (today === -1) return undefined;
  const now = rows[today]!.value!;
  const estimated = rows.findLastIndex(({ ahead }, index) => index > today && ahead !== null);
  const last = rows[estimated];
  const end = last?.ahead ?? null;
  const passing = passingRuns(rows);
  const level = rows[today]!.without;
  const extra = passing.at(-1)?.to === today && level !== null ? now - level : null;
  const passes = extra === null ? -1 : rows.findLastIndex((row, at) => at > today && risenAt(row));
  const way: Way = {
    rows,
    today,
    now,
    sets: extra !== null && isLevels(rows, today, passes !== -1) ? now - extra : now,
    last: last ? estimated : today,
    end,
    range: last ? rangeOf(last) : null,
    target: target ?? null,
    side,
    ranks,
    lift:
      end === null
        ? null
        : last?.next != null
          ? last.next - end
          : lift == null
            ? null
            : // Nobody climbs past the first place.
              ranks
              ? Math.max(Math.min(1, end) - end, -lift)
              : lift,
    passing,
    extra,
    passes: passes === -1 ? null : passes,
    reached: null,
  };
  return { ...way, reached: reachedOf(way) };
}

/** Up to this share of today's rise an estimate may begin with, and still be one without it. */
const LEFT = 0.25;

/**
 * Whether the estimate goes on from the level without today's rise, and not from today's figure: where
 * the rows say beside it what is left of the rise, and else by what it begins with. One that has the
 * rise in it falls with it, day by day; one that has not begins at the level, and drawn from today's
 * figure it would be a crash tomorrow. Only one that begins close to the level, or past it, is taken for
 * that: a rise that closes fast may be nearer to the level by tomorrow too, and drawn from there it would
 * climb and fall again.
 */
function isLevels(rows: readonly WayRow[], today: number, said: boolean): boolean {
  const { value: now, without: level } = rows[today]!;
  const first = rows.find(({ ahead }, index) => index > today && ahead !== null)?.ahead;
  if (first == null || now === null || level === null) return false;
  return said || (first - level) / (now - level) <= LEFT;
}

/** How far two values lie apart: 0 where they are the same to who asks. */
export type Far = (one: number, other: number) => number;

const byNumber: Far = (one, other) => Math.abs(one - other);

/**
 * Whether a value is as good as the target, on whichever side of it that is, or no way from it: `far`
 * is `farApart` where the two are read, so that one written as the target is has reached it.
 */
export const meets = (value: number, target: number, side: Direction, far = byNumber): boolean =>
  (side === "less" ? value <= target : value >= target) || far(value, target) === 0;

/**
 * Every value the plot has to hold for it. A little past the target, so its line is no frame, but not
 * past `max`, the highest value there can be.
 */
export function wayValues(
  { rows, today, end, lift, target, ranks }: Way,
  max = Infinity,
): number[] {
  // Only what is drawn: an old estimate of a day that is measured by now is not, nor is a level alone.
  const values = rows.flatMap((row, index) => {
    if (index <= today) return apart(row) ? [row.without] : [];
    return [row.ahead, row.low, row.high, row.next, risenAt(row) ? row.risen : null];
  });
  if (end !== null && lift !== null) values.push(end + lift);
  // Over the first place there is none.
  if (target !== null && target > 0)
    values.push(
      ranks ? Math.max(1, target * 0.95) : Math.max(target, Math.min(max, target * 1.05)),
    );
  return values.filter((value) => value !== null);
}

/**
 * The runs of rows that stand on another level (`without`), each from the first row that leaves it to
 * the last. A single day on its level between two that are not is still the same rise; two are its end.
 */
function passingRuns(rows: readonly WayRow[]): Stretch[] {
  const runs: { from: number; to: number }[] = [];
  rows.forEach((row, index) => {
    if (!apart(row)) return;
    const run = runs.at(-1);
    const before = rows[index - 1];
    const touches = run?.to === index - 2 && before?.value != null && before.without !== null;
    if (run && (run.to === index - 1 || touches)) run.to = index;
    else runs.push({ from: index, to: index });
  });
  return runs;
}

/**
 * The first row from which on every value, measured or ahead, is as good as the target (`meets`); null
 * where there is none, or where it was there before the chart begins.
 */
export function reachedOf(
  { rows, today, target, side }: Pick<Way, "rows" | "today" | "target" | "side">,
  far?: Far,
): number | null {
  if (target === null) return null;
  const isThere = (value: number) => meets(value, target, side, far);
  const all = rows.map(({ value, ahead }, index) => (index > today ? ahead : value));
  const end = all.findLastIndex((value) => value !== null);
  if (end === -1 || !isThere(all[end]!)) return null;
  const before = all.findLastIndex((value) => value !== null && !isThere(value));
  // From the first row on it was there before the chart begins: nobody saw it get there.
  if (before === -1) return null;
  return all.findIndex((value, index) => index > before && value !== null);
}

/** Between which shares of the days ahead a step whose own path nobody knows sets in, and is whole. */
const [SETS_IN, WHOLE] = [0.09, 0.53];

/**
 * The estimate with the picked step, for every row ahead: the caller's own path, or the first
 * estimate with the step's amount growing in on it. It leaves the first one late and slowly, so it
 * reads as the same way that parts, and is whole by about half of it.
 */
export function nextValues(
  { rows, today, last, lift }: Way,
  xs: readonly number[],
): readonly (number | null)[] {
  if (lift === null) return rows.map(() => null);
  const [start, end] = [xs[today]!, xs[last]!];
  return rows.map(({ ahead, next }, index) => {
    if (index <= today) return null;
    if (next !== null || ahead === null) return next;
    if (rows[last]!.next !== null) return null;
    const share = end > start ? (xs[index]! - start) / (end - start) : 1;
    const t = Math.min(1, Math.max(0, (share - SETS_IN) / (WHOLE - SETS_IN)));
    return ahead + lift * t * t * (3 - 2 * t);
  });
}

/** Closer than this at their ends, in px, two dotted lines are one line drawn badly. */
const CLEAR = 8;
/** From this far apart on, in px, the dots of the second one stand clear of the first one's. */
const PARTS = 4;

/**
 * The row where the way with the picked step parts from the first one, which may be today, if it gets
 * a line of its own: only where the two ends stand clear of each other. A step too small for that
 * shows at the end alone, as the piece of its amount.
 */
export function partsAt(
  way: Way,
  next: readonly (number | null)[],
  /** A value's height in the plot, in px. */
  high: (value: number) => number,
): number | null {
  const { rows, today, end, lift } = way;
  if (end === null || lift === null || Math.abs(high(end + lift) - high(end)) < CLEAR) return null;
  const apartBy = (index: number) => {
    const [first, second] = [rows[index]!.ahead, next[index] ?? null];
    return first === null || second === null ? 0 : Math.abs(high(second) - high(first));
  };
  const first = rows.findIndex((_, index) => index > today && apartBy(index) >= PARTS);
  if (first === -1) return null;
  if (apartBy(first) <= 1.5 * PARTS) return first;
  // With a point a month they may be far apart by then: it sets off from the one before.
  return rows.findLastIndex(
    ({ ahead }, index) => index < first && (index === today || ahead !== null),
  );
}

/** The room between two lines, as one outline: the upper one forwards, the lower one back. */
export function betweenPath(
  top: readonly MaybePoint[],
  foot: readonly MaybePoint[],
  curve: Curve,
): string {
  const known = (points: readonly MaybePoint[], others: readonly MaybePoint[]) =>
    points.filter((point, index): point is Point => point !== null && others[index] != null);
  const [over, under] = [known(top, foot), known(foot, top)];
  if (over.length < 2) return "";
  return `${linePath(over, curve)}${linePath(under.toReversed(), curve).replace("M", "L")}Z`;
}

// --- the words beside the plot --------------------------------------------------------------------

/** How high the groups of words beside the plot are, in px; 0 for one that is not there. */
export type WordHeights = {
  aim: number;
  answer: number;
  ends: number;
  range: number;
  rise: number;
};
/** Where each of them starts, in px from the plot's top. */
export type WordPlaces = WordHeights & { foot: number };

/** Half a line: words stand in the middle of what they name. */
const HALF = 10;
/** The room round the answer, over the target's words, and under them, where rows may follow close. */
const [GAP, CLOSE, TIGHT] = [10, 5, 2];
/** How far the end's words may leave its line for the answer to stand in the middle of the distance. */
const GIVE = 24;

/**
 * Where the words stand, each at the height of what it names: the target's at its line, always, the
 * end's at its own line or as near to it as the target's leave, and what it may be instead beside
 * them. The answer stands in the middle of the distance it measures; where that is too short for it,
 * under the others, or over them where the plot ends before. What names the rise comes last.
 *
 * `foot` is where the last of them ends, which may be under the plot.
 */
export function placeWords(
  /** The target's line and the end's, in px from the plot's top. */
  { target, end, height }: { target: number; end: number; height: number },
  high: WordHeights,
): WordPlaces {
  const [aim, line] = [target - HALF, end - HALF];
  const underAim = aim + high.aim;
  const middle = (target + end - high.answer) / 2;
  let ends = line;
  let range: number;
  let answer: number | undefined;
  if (end >= target) {
    const between = Math.max(Math.round(middle), underAim + GAP);
    const pushed = Math.max(line, between + high.answer + GAP);
    // With nothing said at the end, nothing is pushed.
    if (high.ends + high.range === 0) answer = between;
    else if (pushed - line <= GIVE) [answer, ends] = [between, pushed];
    else ends = Math.max(line, underAim + TIGHT);
    range = ends + high.ends;
  } else if (line + high.ends + high.range + CLOSE <= aim) {
    range = ends + high.ends;
    const between = Math.max(Math.round(middle), range + high.range + GAP);
    if (between + high.answer + GAP <= aim) answer = between;
  } else {
    // The end's words keep the place next to the target's, and what it may be goes over them.
    ends = Math.min(line, aim - CLOSE - high.ends);
    range = ends - high.range;
    if (ends < -HALF) {
      ends = underAim + TIGHT;
      range = ends + high.ends;
    } else if (range < -HALF) range = underAim + TIGHT;
  }
  const foot = Math.max(underAim, ends + high.ends, range + high.range);
  if (answer === undefined) {
    const over = Math.min(aim, ends, range) - GAP - high.answer;
    const under = foot + GAP;
    answer = under + high.answer > height + 2 * HALF && over >= -HALF ? over : under;
  }
  const rise = Math.max(foot, answer + high.answer) + GAP;
  return { aim, answer, ends, range, rise, foot: rise + (high.rise > 0 ? high.rise : -GAP) };
}

/** The font sizes the words stand in, in px. */
const SIZE = { sm: 13.5, xs: 12 } as const;

/** On how many lines a text of a `size` stands in a column of `width` px. */
export const linesOf = (text: string, width: number, size: keyof typeof SIZE = "sm"): number =>
  lineCount(text, SIZE[size], width);

/**
 * The widths of the chart from which on the rise may be named over the plot, in rem, narrowest first:
 * a container query shows it there or among the other words, so nobody measures and a server draws
 * the final picture.
 */
const LANE_TIERS = [42, 48, 56, 64, 76] as const;
export type LaneTier = (typeof LANE_TIERS)[number];

/** An axis of a usual width with its gap, and how far words may reach over it, in px. */
const [AXIS, OVER] = [72, 40];

/**
 * The first of them in which the rise's words end before today's line, with today's own after it;
 * undefined where there is none. They may begin over the numbers of the axis, where nothing stands.
 */
export function laneTier({
  text,
  now,
  today,
  beside,
}: {
  /** What is written of the rise. */
  text: string;
  /** What is written of today. */
  now: string;
  /** Where today stands, as a share of the plot's width. */
  today: number;
  /** What stands beside the plot, in px. */
  beside: number;
}): LaneTier | undefined {
  // The rise with its key, and the room each keeps to the line.
  const before = textWidth(text, SIZE.sm) + 24 + 8 - OVER;
  const after = textWidth(now, SIZE.sm) + 16;
  return LANE_TIERS.find((rem) => {
    const plot = rem * 16 - AXIS - beside;
    return today * plot >= before && (1 - today) * plot >= after;
  });
}
