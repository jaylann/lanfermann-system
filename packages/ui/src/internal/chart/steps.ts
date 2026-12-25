import { numberFormat } from "@/internal/number-places";

import { chartFormat, type ChartFormatFunction, isNothing } from "./format";

/**
 * Steps and changes: the maths of a `Waterfall` (a result built from gains and losses) and a
 * `Dumbbell` (a value before and after), and the signed figures both write. Pure and
 * server-safe.
 */

export type WaterfallStep = {
  name: string;
  /**
   * A gain (positive) or a loss (negative). On a `start` the sum itself, `NaN` where nobody knows
   * it. Ignored on a `total`, which shows the sum so far.
   */
  value: number;
  /**
   * A sum, standing from zero in a total's colour and written without a sign. `total`: the sum so
   * far („Ergebnis“, „Q1“). `start`: the sum the steps after it go on from, its own `value`
   * („Oktober“, compared with November); it opens the chart, or opens it anew further on.
   */
  kind?: "total" | "start";
};

/** A column. What rests on a sum nobody knows (after an unknown start) is `null`. */
export type WaterfallBar = {
  /** Where the column begins: the running sum before the step, or zero for a total or a start. */
  start: number | null;
  /** Where it ends: the running sum after the step. */
  end: number | null;
  /** The running sum after the step. */
  running: number | null;
  /** Whether the sum before it is carried on to it: not to the first one, nor to a start. */
  carried: boolean;
} & (
  | {
      total: false;
      /** What the step adds (negative for a loss). */
      change: number;
    }
  | {
      /** A sum of its own and no change: a total or a start. */
      total: true;
      /** The sum itself. */
      change: number | null;
    }
);

const finite = (value: number) => (Number.isFinite(value) ? value : 0);

/**
 * The columns of a waterfall: each step floats from the running sum before it to the sum after
 * it, a total stands from zero to the sum so far, and a start from zero to its own value, from
 * which the sum goes on. A change that is not a number adds nothing. A start that is not a number
 * is not known, and neither is any sum after it, up to the next start: it is never taken for zero.
 */
export function waterfallBars(steps: readonly WaterfallStep[]): WaterfallBar[] {
  let running: number | null = 0;
  return steps.map(({ kind, value }, index) => {
    const carried = index > 0 && kind !== "start";
    if (kind === "start") running = Number.isFinite(value) ? value : null;
    if (kind === "total" || kind === "start") {
      const start = running === null ? null : 0;
      return { start, end: running, change: running, running, total: true, carried };
    }
    const change = finite(value);
    const start = running;
    if (running !== null) running += change;
    return { start, end: running, change, running, total: false, carried };
  });
}

/**
 * The change from one value to another as a share of the first: 95 → 105 is +0.105. From a
 * negative value the share is taken of its size, so going from −10 to −5 is a rise (+0.5).
 * From zero there is no share to give (`null`), unless nothing changed (0).
 */
export function relativeChange(from: number, to: number): number | null {
  if (from === to) return 0;
  if (from === 0 || !Number.isFinite(from) || !Number.isFinite(to)) return null;
  return (to - from) / Math.abs(from);
}

/**
 * A figure with its sign written out: „+12.400 €“, „−3.100 €“ (the typographic minus), and
 * „±0 €“ for what rounds to nothing, so the direction is said in the figure and never left to a
 * colour. A function writes the size alone, and the sign stands before its text.
 */
export function signedFormat(
  locale: Intl.LocalesArgument = "de-DE",
  options: Intl.NumberFormatOptions | ChartFormatFunction = {},
): (value: number) => string {
  if (typeof options === "function") {
    const { value: write } = chartFormat(locale, options);
    return (value) => {
      const [size, nought] = [write(Math.abs(value)), write(0)];
      if (Number.isNaN(value)) return size;
      return isNothing(size, nought) ? `±${nought}` : `${value < 0 ? "−" : "+"}${size}`;
    };
  }
  const signed = numberFormat(locale, { ...options, signDisplay: "exceptZero" });
  const bare = numberFormat(locale, { ...options, signDisplay: "never" });
  return (value) => {
    const text = signed.format(value);
    // A value that rounds to zero carries no sign in `exceptZero`: say it is neither way. Told
    // by how zero is written, not by looking for a sign: an accounting format writes a loss in
    // brackets („($3,100)“), with no minus to find.
    if (text === signed.format(0)) return `±${bare.format(0)}`;
    return text.replace("-", "−");
  };
}
