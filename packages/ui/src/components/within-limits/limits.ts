/**
 * Where a value stands against its limits, and where in a `WithinLimits` that is drawn. Pure and
 * server-safe: the drawing knows no rule of its own.
 *
 * Limits are an area and not a direction: `{ to }` where less is better, `{ from }` where more is,
 * and both where a value can be too low and too high.
 */
import { known } from "@/internal/chart/scale";

/** A stretch of a scale. An end that is left out has no limit there. */
export type WithinLimitsArea = {
  /** From here on, this amount included. */
  from?: number;
  /** Up to here, this amount included. */
  to?: number;
};

export type Limits = {
  /** Where a value is good. */
  good: WithinLimitsArea;
  /**
   * How far past good it is still fair; past that it is poor. Left out, or without the end a value
   * has left, everything past good is poor.
   */
  fair?: WithinLimitsArea;
};

export type Verdict = "good" | "fair" | "poor";

/** Which end of the limits a value has left. */
export type Side = "under" | "over";

export type Standing = {
  verdict: Verdict;
  /** The end it has left; null where it is good. */
  side: Side | null;
  /** How far through its stretch it stands: from the low end where it is good, else from good. */
  at: number;
  /** Whether it lies past the end of what is drawn, and stands at that end. */
  beyond: boolean;
};

/** A value and where it stands. */
export type Stood = Standing & { value: number };

const endOf = (amount: number | undefined) => (known(amount) ? amount : undefined);

const areaOf = ({ from, to }: WithinLimitsArea): WithinLimitsArea => ({
  from: endOf(from),
  to: endOf(to),
});

/** Whether `amount` lies past `limit`, and not only by what adding floats leaves (0.1 + 0.2). */
const isPast = (amount: number, limit: number) =>
  amount - limit > Math.max(Math.abs(amount), Math.abs(limit)) * 1e-12;

/** Whether two amounts are one and the same, as `isPast` tells them apart. */
export const isSame = (one: number, two: number) => !isPast(one, two) && !isPast(two, one);

/**
 * The limits a row can be judged by: an end that is no number is none, an area without one no
 * limit. Fair begins where good ends, so an end of it that isn't past that of good says nothing.
 */
export function limitsOf(limits: Limits | undefined): Limits | null {
  if (!limits) return null;
  const good = areaOf(limits.good);
  if (good.from === undefined && good.to === undefined) return null;
  const { from, to } = areaOf(limits.fair ?? {});
  const isFairBelow = from !== undefined && good.from !== undefined && isPast(good.from, from);
  const isFairAbove = to !== undefined && good.to !== undefined && isPast(to, good.to);
  return {
    good,
    fair: { from: isFairBelow ? from : undefined, to: isFairAbove ? to : undefined },
  };
}

/** Whether a value can leave good at either end. */
export const isRange = ({ good }: Limits) => good.from !== undefined && good.to !== undefined;

/** Where good and where fair ends on one side. */
export const endsOn = ({ good, fair }: Limits, side: Side) =>
  side === "over" ? ([good.to, fair?.to] as const) : ([good.from, fair?.from] as const);

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** The share of the plot either side of good has in a list with ranges where nothing is fair. */
const BESIDE = 0.28;

/** What is drawn past such a range, as a share of its width, so a row is one scale from end to end. */
const OUTSIDE = BESIDE / (1 - 2 * BESIDE);

/** The width of good, also where its scale has only one end. */
function goodSpan(limits: Limits): number {
  const { good } = limits;
  if (good.from !== undefined && good.to !== undefined) return good.to - good.from;
  const [edge = 0, past] = endsOn(limits, good.to === undefined ? "under" : "over");
  // From nought where the amounts have one (a time, a count).
  if (good.to !== undefined && edge > 0) return edge;
  // A scale through nought (a temperature) and one without an end are as wide as what is known of
  // them: twice the step from good to poor.
  const step = past === undefined ? Math.abs(edge) : Math.abs(past - edge);
  return (step || 1) * 2;
}

/**
 * Where `value` stands. `max` is the most there can be, where a scale has such an end (100 %).
 * `values` are all of the row's: a side of good without a limit is drawn as far as they reach, so
 * two that differ stand apart however far from the limit they are.
 */
export function standingOf(
  value: number,
  limits: Limits,
  max?: number,
  values: readonly number[] = [value],
): Standing {
  const { good, fair } = limits;
  const span = goodSpan(limits);
  if (good.to !== undefined && isPast(value, good.to)) {
    const isFair = fair?.to !== undefined && !isPast(value, fair.to);
    return past(value - good.to, isFair, (fair?.to ?? good.to) - good.to, span, "over");
  }
  if (good.from !== undefined && isPast(good.from, value)) {
    const isFair = fair?.from !== undefined && !isPast(fair.from, value);
    return past(good.from - value, isFair, good.from - (fair?.from ?? good.from), span, "under");
  }
  const low = good.from ?? Math.min((good.to ?? 0) - span, ...values);
  const high = good.to ?? Math.max(max ?? low + span, low, ...values);
  const at = high > low ? clamp((value - low) / (high - low)) : 0;
  return { verdict: "good", side: null, at, beyond: false };
}

/** Past good by `by`: in the fair stretch, `fairSpan` wide, or past that one too. */
function past(by: number, isFair: boolean, fairSpan: number, span: number, side: Side): Standing {
  if (isFair) return { verdict: "fair", side, at: clamp(by / fairSpan), beyond: false };
  // Poor is drawn as far as fair is wide, and past a range as far as its columns leave.
  const reach = fairSpan > 0 ? fairSpan : (span || 1) * OUTSIDE;
  const at = (by - Math.max(0, fairSpan)) / reach;
  return { verdict: "poor", side, at: clamp(at), beyond: at > 1 };
}

/**
 * The columns every row of a list shares, as shares of the plot. Good is one of them, so it is one
 * band through all rows, whatever their unit.
 *
 * Without a range among the rows they are the verdicts, good, fair and poor from the left, for more
 * is better as for less. With one (`sided`), too low stands left of good and too high right of it.
 */
export type Columns = {
  sided: boolean;
  /** Whether a row has a stretch between good and poor. */
  hasFair: boolean;
  /** Poor runs from the left up to here, fair from here to good; both 0 where nothing is sided. */
  poorTo: number;
  goodFrom: number;
  goodTo: number;
  /** Fair runs up to here, poor from here to the right. */
  fairTo: number;
  /** The least width the plot takes beside the names, in px: its limits are said under it. */
  least: number;
};

export function columnsOf(rows: readonly (Limits | null)[]): Columns {
  const sided = rows.some((limits) => limits !== null && isRange(limits));
  const hasFair = rows.some(
    (limits) => limits?.fair?.from !== undefined || limits?.fair?.to !== undefined,
  );
  const least = hasFair ? 312 : 224;
  if (!sided) {
    const [goodTo, fairTo] = hasFair ? [0.38, 0.66] : [0.6, 0.6];
    return { sided, hasFair, poorTo: 0, goodFrom: 0, goodTo, fairTo, least };
  }
  const [poor, fair] = hasFair ? [0.17, 0.19] : [BESIDE, 0];
  return {
    sided,
    hasFair,
    poorTo: poor,
    goodFrom: poor + fair,
    goodTo: 1 - poor - fair,
    fairTo: 1 - poor,
    least,
  };
}

/** Whether a value stands left of good: too low in a list with ranges, else all leave it to the right. */
export const isLeftOf = ({ side }: Standing, { sided }: Columns) => sided && side === "under";

/** A place in the plot: a share of its width and some px, so nothing has to be measured. */
export type Place = { share: number; px: number };

/** Half a ring and 2px: a mark stands wholly on the side of a limit its value is on. */
export const CLEAR = 9;

/** What a value past the end of the drawing keeps to it, for the arrow after it. */
export const PAST = 17;

/** The centre of a value's mark. */
export function placeOf(standing: Standing, { good }: Limits, columns: Columns): Place {
  const { verdict, at, beyond } = standing;
  const { sided, poorTo, goodFrom, goodTo, fairTo } = columns;
  const between = (from: number, to: number, end = CLEAR): Place => ({
    share: from + at * (to - from),
    px: Math.sign(to - from) * (CLEAR - at * (CLEAR + end)),
  });
  if (verdict === "good") {
    // More is better in a list of verdicts: its limit stands at the band's right as well.
    return !sided && good.to === undefined ? between(goodTo, goodFrom) : between(goodFrom, goodTo);
  }
  const isLeft = isLeftOf(standing, columns);
  if (verdict === "fair") return isLeft ? between(goodFrom, poorTo) : between(goodTo, fairTo);
  const end = beyond ? PAST : CLEAR;
  return isLeft ? between(poorTo, 0, end) : between(fairTo, 1, end);
}
