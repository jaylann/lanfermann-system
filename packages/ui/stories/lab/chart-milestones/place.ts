/** Where the marks of a board stand, in px of its plot, and which of them share one mark. */

import type { Milestone } from "./data";

export type Plot = {
  left: number;
  top: number;
  width: number;
  height: number;
  /** Where the line stands at each day, in px of the plot. */
  points: readonly { x: number; y: number }[];
};

/** A day with what happened on it. */
export type MarkedDay = {
  index: number;
  date: string;
  x: number;
  y: number;
  items: readonly Milestone[];
};

/** One mark: the days it stands for, from left to right. */
export type Cluster = {
  key: string;
  /** Its middle, inside the plot. */
  x: number;
  days: readonly MarkedDay[];
  items: readonly Milestone[];
};

export type Span = { item: Milestone; left: number; right: number; from: number; to: number };

export function markedDays(items: readonly Milestone[], days: readonly string[], plot: Plot) {
  const byDay = new Map<number, Milestone[]>();
  for (const item of items) {
    // A span that began before the range is flagged on its first day in it.
    const at = item.until !== undefined && item.at < days[0]! ? days[0]! : item.at;
    const index = days.indexOf(at);
    if (index === -1 || (item.until !== undefined && item.until < days[0]!)) continue;
    byDay.set(index, [...(byDay.get(index) ?? []), item]);
  }
  return [...byDay]
    .sort(([a], [b]) => a - b)
    .map(([index, on]): MarkedDay => ({
      index,
      date: days[index]!,
      ...plot.points[index]!,
      items: on,
    }));
}

export function spansOf(items: readonly Milestone[], days: readonly string[], plot: Plot): Span[] {
  const step = plot.width / (days.length - 1);
  return items.flatMap((item) => {
    if (item.until === undefined || item.until < days[0]!) return [];
    const from = Math.max(0, days.indexOf(item.at));
    const to = days.indexOf(item.until) === -1 ? days.length - 1 : days.indexOf(item.until);
    return [
      {
        item,
        from,
        to,
        left: Math.max(0, plot.points[from]!.x - step / 2),
        right: Math.min(plot.width, plot.points[to]!.x + step / 2),
      },
    ];
  });
}

/** How far a mark may reach past the plot, in px: a single one on the last day stays centred. */
const EDGE = 12;

/**
 * Joins the days whose marks would touch: `widthOf` says how wide a mark of these milestones is,
 * `gap` the least room between two. By an edge a mark is moved in first (`EDGE` past the plot at
 * most), so one that was moved is not laid over the one before it.
 */
export function clustersOf(
  days: readonly MarkedDay[],
  widthOf: (items: readonly Milestone[]) => number,
  plotWidth: number,
  gap = 4,
): Cluster[] {
  const groups: MarkedDay[][] = days.map((day) => [day]);
  const half = (group: MarkedDay[]) => widthOf(group.flatMap(({ items }) => items)) / 2;
  const middle = (group: MarkedDay[]) => {
    const inset = half(group) - EDGE;
    return Math.min(plotWidth - inset, Math.max(inset, (group[0]!.x + group.at(-1)!.x) / 2));
  };
  for (let i = 0; i + 1 < groups.length;) {
    const [a, b] = [groups[i]!, groups[i + 1]!];
    if (middle(b) - half(b) - (middle(a) + half(a)) >= gap) {
      i++;
      continue;
    }
    groups.splice(i, 2, [...a, ...b]);
    // The joined mark is wider: it may reach the one before it now.
    i = Math.max(0, i - 1);
  }
  return groups.map((group) => ({
    key: String(group[0]!.index),
    x: middle(group),
    days: group,
    items: group.flatMap(({ items }) => items),
  }));
}
