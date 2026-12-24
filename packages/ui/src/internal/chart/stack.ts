import { known } from "./scale";

/**
 * What a readout says of one stack: the parts it names, the sum of all of them (`null` where none
 * was counted), and whether the sum is said (`summed`).
 */
export type StackReading<Part> = { parts: Part[]; total: number | null; summed: boolean };

/**
 * How one stack is read out (Justin, 2026-12-15):
 *
 * - Only the parts that hold something there are named, in their order. A part written as
 *   nought is left out, as six lines of „0,00 $“ around the one service that cost something
 *   hide it. Nought is what `write` makes of it, not the amount: a part of 0.004 that the
 *   chart's format writes „0,00 $“ has no line, in any format or unit.
 * - The sum is said where two or more parts are named. One part alone is the sum already, so
 *   it stands without it; no part at all is the sum alone, never an empty readout.
 *
 * A part nobody counted (`null`) is no nought: it is named, and the sum is not said, since nobody
 * knows it. Where no part was counted, the sum alone says so, in one line and not one for each.
 *
 * The sum is that of every part, the ones left out too, so it can be a rounding step above the
 * lines beside it (two parts of 0.004 and one of 1: „1,00 $“ and a sum of „1,01 $“).
 * Server-safe.
 */
export function stackReading<Part>(
  parts: readonly Part[],
  amount: (part: Part) => number | null,
  write: (amount: number) => string,
): StackReading<Part> {
  const nought = write(0);
  const amounts = parts.map(amount);
  const counted = amounts.filter(known);
  if (parts.length > 0 && counted.length === 0) return { parts: [], total: null, summed: true };
  const named = parts.filter((_, place) => {
    const own = amounts[place]!;
    return !known(own) || write(own) !== nought;
  });
  return {
    parts: named,
    total: counted.reduce((sum, part) => sum + part, 0),
    summed: counted.length === parts.length && named.length !== 1,
  };
}
