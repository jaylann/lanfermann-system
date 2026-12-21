import { shareOptions } from "@/internal/chart/format";

/**
 * The arithmetic of a funnel's flow, apart from its markup: what each bar measures, the faint
 * bar behind it, and the share it keeps. Plain functions, so the rules are tested on numbers.
 */

/** What a step needs to be measured. */
export type FlowStepInput = {
  value: number;
  /** `false`: the step is also entered from elsewhere, and no share is taken into it. */
  rate?: false;
};

/** One step as it is drawn. */
export type FlowRow = {
  /** The bar: the step's share of the step its stretch opened with, from 0 to 1. */
  fraction: number;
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
 * each step with `rate: false` opens another, since people also reach it from elsewhere (a
 * site's visits come from every referrer, not only from the clicks before). A bar is its step's
 * share of the step its stretch opened with, so it never reads as a share of a step it is not
 * part of; a step larger than that fills its track and no more. The step that opens a stretch
 * has no faint bar behind it and no rate.
 *
 * The rate is the share of the step before (`previous`) or of the stretch's first step
 * (`first`): after a step without a rate into it, the steps are measured against that step.
 */
export function flowRows(steps: readonly FlowStepInput[], rate: "previous" | "first"): FlowRow[] {
  let base = 0;
  return steps.map((step, index): FlowRow => {
    const value = amountOf(step.value);
    if (index === 0 || step.rate === false) {
      base = value;
      return { fraction: value > 0 ? 1 : 0, before: null, kept: null, opens: true };
    }
    const before = amountOf(steps[index - 1]?.value ?? 0);
    const share = (count: number) => (base > 0 ? Math.min(1, count / base) : 0);
    const against = rate === "first" ? base : before;
    return {
      fraction: share(value),
      before: share(before),
      kept: against > 0 ? value / against : null,
      opens: false,
    };
  });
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
 * How a rate is written: whole percent („38 %“), and with one decimal under ten percent
 * („3,7 %“), where a step that keeps few would otherwise read „4 %“ or „0 %“.
 */
export function rateOptions(kept: number): Intl.NumberFormatOptions {
  return kept < 0.1 ? { style: "percent", maximumFractionDigits: 1 } : shareOptions;
}
