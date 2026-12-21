/**
 * Where a week's or a day's grid puts things on a day's hours. A day is 96 quarter hours, its
 * rows, counted from 0 at midnight; an entry is a moment, drawn as a card a few rows high from
 * its quarter hour, and cards that would overlap stand side by side in lanes. Pure, so the grid
 * and the carry turn a pointer into a time with the same numbers (`calendar-slots.test.ts`).
 */
import { minutesOf, timeOfMinutes } from "./calendar-time";

/** A row's length in minutes. */
export const SLOT_MINUTES = 15;
/** The rows of a day. */
export const SLOTS_PER_DAY = (24 * 60) / SLOT_MINUTES;
/**
 * How many rows a card covers from its moment's row: 45 minutes in a week's narrow column (the
 * time over one line of the title), an hour in a day's (two lines under the time). An entry is
 * a moment, so the height says nothing: it is what the words need.
 */
export const CARD_SLOTS = { week: 3, day: 4 } as const;
/** How many cards stand side by side at most: the last lane says how many more there are. */
export const MAX_LANES = { week: 2, day: 4 } as const;
/** The hour a grid shows at its top when it opens, unless now is later. */
export const FIRST_HOUR = 7;

/** `row` within the day: the first or the last where it lies outside, the first for no number. */
const clampRow = (row: number): number =>
  Number.isFinite(row) ? Math.min(SLOTS_PER_DAY - 1, Math.max(0, Math.floor(row))) : 0;

/** The row of a time's quarter hour. */
export function rowOfTime(time: string): number {
  return clampRow(minutesOf(time) / SLOT_MINUTES);
}

/** The time a row starts at. */
export function timeOfRow(row: number): string {
  return timeOfMinutes(clampRow(row) * SLOT_MINUTES);
}

/** The row a point `offsetPx` below a day's top falls in, for a column `columnHeightPx` high. */
export function rowAtOffset(offsetPx: number, columnHeightPx: number): number {
  if (!(columnHeightPx > 0)) return 0;
  return clampRow((offsetPx / columnHeightPx) * SLOTS_PER_DAY);
}

/** The row a card of `span` rows is drawn from: its own, or the last it fits in before midnight. */
export const drawnRow = (row: number, span: number): number =>
  Math.min(clampRow(row), SLOTS_PER_DAY - span);

/** The hour a grid opens at: `FIRST_HOUR`, or the one before now where today is in sight later. */
export function firstHourOf(todayInSight: boolean, nowMinutes: number | null): number {
  if (!todayInSight || nowMinutes === null) return FIRST_HOUR;
  return Math.max(FIRST_HOUR, Math.floor(nowMinutes / 60) - 1);
}

/** A card or a „+n“ on a day's grid: from which row, how many rows, in which of how many lanes. */
export type Laid<T> = { row: number; span: number; lane: number; lanes: number } & (
  { kind: "item"; item: T } | { kind: "more"; items: readonly T[] }
);

/** A lane's latest occupant while a day is laid out: its entries and the row it ends at. */
type Cell<T> = { items: T[]; row: number; lane: number; end: number };

/** Cards that overlap one another, directly or through a third: they share their lanes' count. */
type Cluster<T> = { cells: Cell<T>[]; lanes: Cell<T>[]; end: number };

/**
 * Puts `item` at `row` into the first lane free there, or a new one; where all `maxLanes` are
 * taken it joins the last lane's occupant, which then stands for more than one.
 */
function place<T>(cluster: Cluster<T>, item: T, row: number, span: number, maxLanes: number) {
  const free = cluster.lanes.findIndex((cell) => cell.end <= row);
  const lane = free === -1 ? cluster.lanes.length : free;
  const last = cluster.lanes[maxLanes - 1];
  if (lane >= maxLanes && last) {
    last.items.push(item);
    last.end = Math.max(last.end, row + span);
  } else {
    const cell = { items: [item], row, lane, end: row + span };
    cluster.lanes[lane] = cell;
    cluster.cells.push(cell);
  }
  cluster.end = Math.max(cluster.end, row + span);
}

/** A cluster's cells as laid entries, each as wide as the cluster's lanes allow. */
function laidOf<T>(cluster: Cluster<T>, span: number): Laid<T>[] {
  const lanes = cluster.lanes.length;
  return cluster.cells.map(({ items, row, lane }) => {
    const [only] = items;
    return items.length === 1 && only !== undefined
      ? { kind: "item", item: only, row, span, lane, lanes }
      : { kind: "more", items, row, span, lane, lanes };
  });
}

/**
 * A day's entries as cards on its rows, in order of their rows (so Tab walks them by time). Each
 * card covers `span` rows from its time's quarter hour, or ends at midnight; cards that overlap
 * stand side by side, up to `maxLanes`. Where more overlap, the last lane holds a „+n“ for the
 * rest, as a month's cell says „+n weitere“. Entries at the same row keep the order given.
 */
export function layoutDay<T>(
  items: readonly T[],
  timeOf: (item: T) => string,
  { span, maxLanes }: { span: number; maxLanes: number },
): Laid<T>[] {
  const lanesAtMost = Math.max(1, maxLanes);
  const sorted = items
    .map((item, order) => ({ item, order, row: drawnRow(rowOfTime(timeOf(item)), span) }))
    .sort((a, b) => a.row - b.row || a.order - b.order);
  const laid: Laid<T>[] = [];
  let cluster: Cluster<T> = { cells: [], lanes: [], end: 0 };
  for (const { item, row } of sorted) {
    if (row >= cluster.end) {
      laid.push(...laidOf(cluster, span));
      cluster = { cells: [], lanes: [], end: 0 };
    }
    place(cluster, item, row, span, lanesAtMost);
  }
  laid.push(...laidOf(cluster, span));
  return laid;
}
