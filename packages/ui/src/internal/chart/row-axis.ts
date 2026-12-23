/**
 * One axis shared by many rows: where a value stands across the row, how much of it a range covers,
 * and how thick a bar is for its amount. `OutlierList` draws on it; it knows nothing of what the rows
 * mean, so any list whose rows are read against each other can.
 *
 * Every place is a share from 0 to 1, as in `scale.ts`. Pure and server-safe.
 */
import { extent, share } from "./scale";

export type RowAxis = {
  /** The lowest and the highest value the row has room for; nought lies within or at an end. */
  domain: [low: number, high: number];
  /** Where a value stands, held to the row's two ends. */
  at: (value: number) => number;
  /** What a range covers of the row. */
  span: (low: number, high: number) => RowSpan;
};

export type RowSpan = {
  from: number;
  to: number;
  /** The range goes on past the row there, so its end is a cut and no end: draw it square. */
  cutStart: boolean;
  cutEnd: boolean;
};

/**
 * The axis that holds every one of `values`, and nought. Give it each mark, since a mark held at the
 * edge would say a wrong value, and each range that has to be seen whole; one left out is cut at the
 * row's edge, and `span` says so. Give it the rows that are folded away as well: then unfolding them
 * moves no mark.
 *
 * `air` is the share of the whole left free past the outermost value. Where all of them lie on one
 * side nought is that end itself, without any.
 */
export function rowAxis(values: readonly (number | null)[], air = 0.02): RowAxis {
  const [low, high] = extent([...values, 0]) ?? [0, 0];
  const room = (high - low) * air;
  const domain: [number, number] = [low < 0 ? low - room : 0, high > 0 ? high + room : 0];
  // Nothing but nought: it stands at the start of an axis of its own.
  if (domain[0] === domain[1]) domain[1] = 1;
  const at = (value: number) => Math.min(1, Math.max(0, share(value, domain)));
  return {
    domain,
    at,
    span: (from, to) => ({
      from: at(from),
      to: at(to),
      cutStart: from < domain[0],
      cutEnd: to > domain[1],
    }),
  };
}

/** A share as a CSS percentage, short and without float noise. */
export const pct = (value: number) => `${Math.round(value * 100_000) / 1000}%`;

/**
 * How thick each bar is for its amount, the largest `most` px: an even number of px, so that all of
 * them have one middle, and two at the least, since one reads as a rule. A nought has none.
 */
export function thicknesses(amounts: readonly number[], most: number): number[] {
  const top = Math.max(0, ...amounts.map(Math.abs));
  return amounts.map((amount) =>
    amount === 0 ? 0 : Math.max(2, 2 * Math.round(((Math.abs(amount) / top) * most) / 2)),
  );
}

/** The place of a bar `height` px thick in the middle of its row, both edges on whole px. */
export const middle = (height: number) => ({
  top: `calc(50% - ${Math.floor(height / 2)}px)`,
  height,
});
