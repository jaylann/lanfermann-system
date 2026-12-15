/** What a readout says of one stack: the parts it names, and the sum of all of them. */
export type StackReading<Part> = { parts: Part[]; total: number };

/**
 * How one stack is read out: only the parts that hold something there, in their order, and the
 * sum. A part at nought is left out, as six lines of „0,00 $“ around the one service that cost
 * something hide it (Justin, 2026-12-15). The sum always stands, so a stack of nothing still
 * reads as its sum of nought, never as an empty readout.
 *
 * Nought is the amount itself, not how it is written: a part of 0.004 that a format rounds to
 * „0,00 $“ is still named, since it is in the sum. Server-safe.
 */
export function stackReading<Part>(
  parts: readonly Part[],
  amount: (part: Part) => number,
): StackReading<Part> {
  return {
    parts: parts.filter((part) => amount(part) !== 0),
    total: parts.reduce((sum, part) => sum + amount(part), 0),
  };
}
