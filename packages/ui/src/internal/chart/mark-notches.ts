/**
 * Where the notches of a strip of marks stand (`MarkStrip`): each on its day, as long as a day is
 * wide enough to see. In a year on a phone it is not: notches of neighbouring days would run into one
 * thick mark, which says less than it seems to. There they are one, as high as what it stands for, and
 * one that would touch the line of a chip stands beside it.
 *
 * Laid out once for each width of the plot (`MARK_TIERS`), as the chips are, so a server draws it.
 *
 * Pure and server-safe.
 */

import { byTier, MARK_TIERS } from "./mark-layout";
import type { MarkerFlag, MarkerSpan } from "./markers";

/** The least room from the middle of one line to the next, in px: more where a finger reads them. */
const APART = { narrow: 3, wide: 2, from: 560 } as const;

/** A place along the plot: a share of its width, and how far aside of there, in px. */
export type NotchPlace = { x: number; shift: number };

export type Notch = NotchPlace & {
  /** The days it stands for; none where something only ends. */
  days: readonly number[];
  /** What ends here, by its place among the strip's spans: two of them may begin on one day. */
  closes: readonly number[];
  /** How much happened on its days. */
  count: number;
};

/** The notches for one or more tiers, by their place in `MARK_TIERS`. */
export type NotchLayout = { tiers: readonly number[]; notches: readonly Notch[] };

type Item = { x: number; day?: number; closes?: number; count: number };

const mean = (group: readonly Item[]) => (group[0]!.x + group.at(-1)!.x) / 2;

/** The notches between two lines of chips (or an end of the plot), at places in px. */
function between(items: readonly Item[], low: number, high: number, width: number, apart: number) {
  const groups = items.map((item) => [item]);
  // Between two chips' lines this close there is room for one, in the middle.
  const at = (group: readonly Item[]) =>
    low > high ? (low + high) / 2 : Math.min(high, Math.max(low, mean(group) * width));
  for (;;) {
    const near = groups.findIndex(
      (group, one) => one > 0 && at(group) - at(groups[one - 1]!) < apart,
    );
    if (near === -1) break;
    groups.splice(near - 1, 2, [...groups[near - 1]!, ...groups[near]!]);
  }
  return groups.map((group): Notch => ({
    x: mean(group),
    shift: at(group) - mean(group) * width,
    days: group.flatMap(({ day }) => day ?? []),
    closes: group.flatMap(({ closes }) => closes ?? []),
    count: group.reduce((sum, { count }) => sum + count, 0),
  }));
}

/**
 * The notches for every width: one for each of `flags` that no chip stands on (`told`), and one where
 * one of `spans` ends. Tiers that come out the same share a layout.
 */
export function layNotches(
  flags: readonly MarkerFlag<unknown>[],
  told: readonly MarkerFlag<unknown>[],
  spans: readonly MarkerSpan<unknown>[],
  xs: readonly number[],
): NotchLayout[] {
  const lines = told.map(({ index }) => index);
  const items = [
    ...flags.map(({ index, markers }) => ({ index, day: index, count: markers.length })),
    ...spans
      .map(({ to, endsAfter }, closes) => ({ index: to, closes, count: 0, endsAfter }))
      .filter(({ endsAfter }) => !endsAfter)
      .map(({ endsAfter: _, ...item }) => item),
  ]
    .filter(({ index }) => !lines.includes(index))
    .map(({ index, ...item }): Item => ({ x: xs[index]!, ...item }))
    .toSorted((a, b) => a.x - b.x);
  const edges = [-Infinity, ...lines.map((index) => xs[index]!), Infinity];
  const lay = (width: number) => {
    const apart = width < APART.from ? APART.narrow : APART.wide;
    return edges.slice(1).flatMap((end, one) => {
      const start = edges[one]!;
      const own = items.filter(({ x }) => x > start && x < end);
      return own.length === 0
        ? []
        : between(
            own,
            // Beside the line of a chip at the plot's very end there may be less room than that.
            Math.min(width, start * width + apart),
            Math.max(0, end * width - apart),
            width,
            apart,
          );
    });
  };
  const keyOf = (notches: readonly Notch[]) =>
    notches
      .map(({ days, closes, shift }) => `${days.join(" ")}|${closes.join(" ")}|${shift.toFixed(1)}`)
      .join();
  return byTier(MARK_TIERS, lay, keyOf).map(({ tiers, layout }) => ({ tiers, notches: layout }));
}
