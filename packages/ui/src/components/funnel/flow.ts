import { neverAsZero, numberFormatter } from "@/lib/format";

/**
 * The arithmetic of a funnel's flow, apart from its markup: what each bar measures, the faint
 * bar behind it, and the share it keeps. Plain functions, so the rules are tested on numbers.
 */

/**
 * The share into a step, where it is not the count against the count before: handed in (from 0
 * to 1), `null` for one that is not known, `false` where the step starts a new count.
 */
export type FlowRate = number | null | false;

/** What a step needs to be measured. */
export type FlowStepInput = {
  value: number;
  /** Left out, the share is taken from the counts. */
  rate?: FlowRate;
};

/** One step as it is drawn. */
export type FlowRow = {
  /**
   * The bar: the step's share of the step its stretch opened with, from 0 to 1; null where
   * nothing is measured, at a step without a rate.
   */
  fraction: number | null;
  /** The faint bar behind it, the step before on the same base; null where a stretch opens. */
  before: number | null;
  /** The share kept from the step before (or from the stretch's first); null where none is. */
  kept: number | null;
  /** Whether a stretch opens here: at the first step, and at a step without a rate into it. */
  opens: boolean;
};

/** What a step counts on the scale: nothing where it is below zero or no number (`NaN`). */
export function amountOf(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

/**
 * The rows of one flow. A flow is measured in stretches: the first opens at the first step, and
 * each step without a rate opens another: one with `rate: false`, since people also reach it
 * from elsewhere (a site's visits come from every referrer, not only from the clicks before),
 * and one with `rate: null`, whose share of the step before nobody knows. A bar is its step's
 * share of the step its stretch opened with, so it never reads as a share of a step it is not
 * part of; a step larger than that fills its track and no more. The first step's bar is the
 * whole its flow is measured on. A step that opens a later stretch has no bar: nothing is
 * measured there, and a full one would read as the size of its count.
 *
 * The rate is the share of the step before (`previous`) or of the stretch's first step
 * (`first`): after a step without a rate into it, the steps are measured against that step.
 *
 * A rate handed in is counted over other days than the two counts, so the bar follows the rate
 * and not the counts. In `previous` it ends at that share of the bar before, and the steps after
 * it go on from there: the gap in a bar is so always the rate written beside it. In `first` it is
 * read as the share of the stretch's first step, as every rate is there, and the steps after it
 * are measured by their counts again.
 *
 * Where the step before has no length (a rate or a count of 0) and the next is a share of it all
 * the same, half of nothing would be written with no bar beside it. That step starts the scale
 * anew, as after a step without a rate: the bar before it is full.
 */
export function flowRows(steps: readonly FlowStepInput[], rate: "previous" | "first"): FlowRow[] {
  // The count a full bar stands for, and how far the step before reaches on it.
  let base = 0;
  let reached = 0;
  const shares = keptShares(steps, rate);
  const capped = (share: number) => Math.min(1, share);
  return steps.map((step, index): FlowRow => {
    const value = amountOf(step.value);
    const given = step.rate === undefined ? undefined : shareOf(step.rate);
    if (index === 0 || given === null) {
      base = value;
      reached = value > 0 ? 1 : 0;
      return { fraction: index === 0 ? reached : null, before: null, kept: null, opens: true };
    }
    const against = rate === "first" ? base : amountOf(steps[index - 1]?.value ?? 0);
    if (rate === "previous" && reached === 0 && (given !== undefined || against > 0)) {
      base = against;
      reached = 1;
    }
    const before = reached;
    if (given !== undefined) {
      reached = rate === "first" ? given : before * given;
      if (rate === "previous" && reached > 0) base = value / reached;
      return { fraction: capped(reached), before: capped(before), kept: given, opens: false };
    }
    reached = base > 0 ? value / base : 0;
    return {
      fraction: capped(reached),
      before: capped(before),
      kept: shares[index]!,
      opens: false,
    };
  });
}

/** What a step needs for its share: its count may be unknown (`null`), or it counts nobody (`false`). */
export type FlowShareInput = { value: number | null | false; rate?: FlowRate };

/** A step's share, and the step it is a share of: null where there is none. */
export type FlowShare = { share: number | null; of: number | null };

/**
 * The share each step keeps of the one before it, or of its stretch's first (`flowRows`). Of a count
 * nobody knows there is no share, and of the step before it none either. A step that counts nobody
 * parts the flow: the one after it starts a new count, unless it brings a rate.
 */
export function flowShares(
  steps: readonly FlowShareInput[],
  rate: "previous" | "first",
): FlowShare[] {
  /** What the shares are of: the step before, or the first of its stretch, and what it counts. */
  let base: { of: number; count: number | null } | null = null;
  /** Whether the next step starts a new count, unless it brings a rate. */
  let isParted = false;
  return steps.map(({ value, rate: given }, index) => {
    const handed = given === undefined ? undefined : shareOf(given);
    const against = base;
    const of = against?.of ?? null;
    if (value === false) {
      isParted = true;
      return { share: index === 0 ? null : (handed ?? null), of };
    }
    const count = value === null ? null : amountOf(value);
    const opens = index === 0 || handed === null || (isParted && handed === undefined);
    isParted = false;
    if (opens || rate === "previous") base = { of: index, count };
    if (opens) return { share: null, of: null };
    if (handed !== undefined) return { share: handed, of };
    const whole = against?.count ?? 0;
    return { share: count !== null && whole > 0 ? count / whole : null, of };
  });
}

/** The shares alone. */
export const keptShares = (steps: readonly FlowShareInput[], rate: "previous" | "first") =>
  flowShares(steps, rate).map(({ share }) => share);

/** A rate handed in as a share: null where there is none, or no number is given. */
function shareOf(rate: FlowRate): number | null {
  return rate === false || rate === null || !Number.isFinite(rate) ? null : Math.max(0, rate);
}

/**
 * Where the bar of the step that joins several flows is cut: one place between each two parts,
 * as a share of the bar. The parts are the flows' last steps in their order; the bar is the
 * joined step, which may count more than its parts (people who came another way), so the parts
 * are measured against the larger of the two. A cut at either end of the bar is left out.
 */
export function joinCuts(parts: readonly number[], joined: number): number[] {
  const amounts = parts.map(amountOf);
  const whole = Math.max(
    amountOf(joined),
    amounts.reduce((sum, part) => sum + part, 0),
  );
  if (whole <= 0) return [];
  // Where the joined step counts more than its parts, the rest of the bar is a part of its own,
  // so the last part's end is a cut too.
  const cuts: number[] = [];
  let reached = 0;
  for (const part of amounts) {
    reached += part;
    const cut = reached / whole;
    if (cut > 0 && cut < 1 && cut !== cuts.at(-1)) cuts.push(cut);
  }
  return cuts;
}

/**
 * How a rate is written: whole percent („38 %“), one decimal under ten percent („3,7 %“) and two
 * under one („0,08 %“), where a step that keeps few would otherwise read „4 %“ or „0,1 %“. With
 * `decimals` it has exactly as many, whatever its size.
 */
export function rateOptions(kept: number, decimals?: number): Intl.NumberFormatOptions {
  const most = decimals ?? (kept < 0.01 ? 2 : kept < 0.1 ? 1 : 0);
  return { style: "percent", minimumFractionDigits: decimals, maximumFractionDigits: most };
}

/** A rate as it is written in `locale`: one that would round to nothing is „< 0,01 %“, not „0 %“. */
export function rateText(kept: number, locale: string, decimals?: number): string {
  return neverAsZero(kept, numberFormatter(locale, rateOptions(kept, decimals)));
}
