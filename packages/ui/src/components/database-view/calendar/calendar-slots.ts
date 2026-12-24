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

/**
 * A card or a „+n“ on a day's grid: from which row, how many rows, in which of how many lanes.
 * What a „+n“ holds and the row it begins at change with what is kept, also while its list is
 * open. Its `id` does not: the row its cluster begins at and its number there, from 0 on.
 */
export type Laid<T> = { row: number; span: number; lane: number; lanes: number } & (
  { kind: "item"; item: T } | { kind: "more"; items: readonly T[]; id: string }
);

/** An entry with the row its card is drawn from. */
type Card<T> = { item: T; row: number };

/** What stands in a lane: a card, or a „+n“ that has gathered more, and the row it ends at. */
type Cell<T> = { cards: Card<T>[]; row: number; lane: number; end: number };

/** Whether a card at `row` stands beside fewer than `lanes` of `cards` wherever it reaches. */
function fits<T>(cards: readonly Card<T>[], row: number, span: number, lanes: number): boolean {
  return Array.from({ length: span }, (_, at) => row + at).every(
    (at) => cards.filter((card) => card.row <= at && at < card.row + span).length < lanes,
  );
}

/**
 * Puts cards that overlap one another, directly or through a third, into lanes. `cards` are in
 * the day's order; `choice` is the order in which they are given a lane of their own, which all
 * lanes but the last are for. The last holds what they have no room for: a card, or a „+n“ from
 * the row of its first on, while more come before the ones it holds have ended.
 */
function intoLanes<T>(
  cards: readonly Card<T>[],
  choice: readonly Card<T>[],
  span: number,
  maxLanes: number,
): Cell<T>[] {
  const last = maxLanes - 1;
  const own: Card<T>[] = [];
  for (const card of choice) if (fits(own, card.row, span, last)) own.push(card);
  const cells: Cell<T>[] = [];
  // Each lane's latest occupant.
  const lanes: (Cell<T> | undefined)[] = Array.from({ length: maxLanes });
  for (const card of cards) {
    const { row } = card;
    const free = lanes.findIndex((cell) => !cell || cell.end <= row);
    const lane = own.includes(card) ? free : last;
    const there = lanes[lane];
    if (there && there.end > row) {
      there.cards.push(card);
      there.end = row + span;
    } else {
      const cell = { cards: [card], row, lane, end: row + span };
      lanes[lane] = cell;
      cells.push(cell);
    }
  }
  return cells;
}

/**
 * Lays out cards that overlap one another. Where a kept one would stand behind „+n“, the kept
 * ones are given their lanes first: it has one beside the count, and a card that gives way is
 * counted with the others. A kept one that is drawn anyway changes nothing.
 */
function cellsOf<T>(
  cards: readonly Card<T>[],
  { span, maxLanes }: { span: number; maxLanes: number },
  keeps: (item: T) => boolean,
): Cell<T>[] {
  const isKept = ({ item }: Card<T>) => keeps(item);
  const cells = intoLanes(cards, cards, span, maxLanes);
  if (!cells.some((cell) => cell.cards.length > 1 && cell.cards.some(isKept))) return cells;
  const others = cards.filter((card) => !isKept(card));
  return (
    intoLanes(cards, [...cards.filter(isKept), ...others], span, maxLanes)
      // A „+n“ can begin at the kept card's row and be found first: it stands to its right.
      .sort((a, b) => a.row - b.row || a.lane - b.lane)
  );
}

/**
 * A day's entries as cards on its rows, in order of their rows and, at the same one, of their
 * lanes (so Tab walks them by time, and from left to right). Each card covers `span` rows from
 * its time's quarter hour, or ends at midnight; cards that overlap stand side by side, up to
 * `maxLanes`. Where more overlap, the last lane holds a „+n“ for the rest, as a month's cell says
 * „+n weitere“, and never one that `keeps` names, as long as there is a lane for it beside the
 * count. Entries at the same row keep the order given.
 */
export function layoutDay<T>(
  items: readonly T[],
  timeOf: (item: T) => string,
  { span, maxLanes }: { span: number; maxLanes: number },
  keeps: (item: T) => boolean,
): Laid<T>[] {
  const room = { span, maxLanes: Math.max(1, maxLanes) };
  // Stable: equal rows keep the order given.
  const cards = items
    .map((item) => ({ item, row: drawnRow(rowOfTime(timeOf(item)), span) }))
    .sort((a, b) => a.row - b.row);
  const clusters: Card<T>[][] = [];
  for (const [at, card] of cards.entries()) {
    const before = cards[at - 1];
    if (before && card.row < before.row + span) clusters.at(-1)?.push(card);
    else clusters.push([card]);
  }
  return clusters.flatMap((cluster) => {
    const cells = cellsOf(cluster, room, keeps);
    const start = cluster[0]?.row;
    let nth = 0;
    const lanes = Math.max(...cells.map((cell) => cell.lane + 1));
    return cells.map(({ cards: held, row, lane }): Laid<T> => {
      const [only] = held;
      return held.length === 1 && only !== undefined
        ? { kind: "item", item: only.item, row, span, lane, lanes }
        : {
            kind: "more",
            items: held.map((card) => card.item),
            id: `${start} ${nth++}`,
            row,
            span,
            lane,
            lanes,
          };
    });
  });
}
