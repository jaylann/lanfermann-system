/**
 * Where a carried card would land on a board, and how far everything else moves to make room
 * for it. Pure: the board is measured once when a card is lifted (in the layout pixels of its
 * lane, so a scroll or a transform changes nothing), and every move of the hand is answered
 * from these numbers.
 */

/** A card or the foot of a column („Neu“), where it stands in its column: its top and height. */
export type PlaceBox = { key: string; top: number; height: number };

/** A column as it stood when the card was lifted. */
export type ColumnBox = {
  key: string;
  left: number;
  width: number;
  /** Where its cards begin: the first slot of an empty column. */
  listTop: number;
  /** The space between two cards. */
  gap: number;
  /** Its cards, in order. */
  places: readonly PlaceBox[];
  /** What follows the cards and moves with them: „N weitere anzeigen“, „Neu“. */
  tails: readonly PlaceBox[];
  /** Where its content ends, padding included. */
  bottom: number;
};

/** A place among a column's cards, counted without the carried ones. */
export type Slot = { column: string; index: number };

/**
 * The tops of a column's slots with the carried cards taken out: `tops[k]` is where a card put
 * before the k-th remaining one would stand (`tops[n]` after the last). `ids` are the remaining
 * cards in order.
 */
export function slotTops(
  column: ColumnBox,
  carried: ReadonlySet<string>,
): { keys: string[]; tops: number[] } {
  const keys: string[] = [];
  const tops: number[] = [];
  let removed = 0;
  let end = column.listTop;
  for (const place of column.places) {
    if (carried.has(place.key)) {
      removed += place.height + column.gap;
      continue;
    }
    keys.push(place.key);
    tops.push(place.top - removed);
    end = place.top - removed + place.height + column.gap;
  }
  tops.push(keys.length === 0 ? column.listTop : end);
  return { keys, tops };
}

/**
 * The column the hand is over: the one whose span holds `x`, else the nearer edge in a gap,
 * else the first or the last. The current one keeps the hand while another is not nearer by
 * more than `slop`, so a hand resting on the border does not change its mind.
 */
export function columnAt(
  columns: readonly ColumnBox[],
  x: number,
  current: string | null,
  slop = 16,
): ColumnBox | null {
  if (columns.length === 0) return null;
  const away = (column: ColumnBox) =>
    x < column.left
      ? column.left - x
      : x > column.left + column.width
        ? x - column.left - column.width
        : 0;
  let best = columns[0]!;
  for (const column of columns) if (away(column) < away(best)) best = column;
  const held = columns.find((column) => column.key === current);
  if (held && held !== best && away(held) <= away(best) + slop) return held;
  return best;
}

/**
 * The slot whose middle is nearest to where the carried card's middle is (`y`): two cards
 * change places when the carried one's edge passes the other's middle, whatever their heights.
 * The current slot stays while another is not nearer by more than `slop`.
 */
export function indexAt(
  tops: readonly number[],
  height: number,
  y: number,
  current: number | null,
  slop = 8,
): number {
  if (tops.length === 0) return 0;
  const away = (index: number) => Math.abs((tops[index] ?? 0) + height / 2 - y);
  let best = 0;
  for (let index = 1; index < tops.length; index += 1) if (away(index) < away(best)) best = index;
  if (current !== null && current >= 0 && current < tops.length && current !== best) {
    if (away(current) <= away(best) + slop) return current;
  }
  return best;
}

/**
 * How far every card and foot moves while a card is carried, by key: up where a carried card
 * left a gap above it, down by the slot's height where it stands at or after the slot in the
 * column the hand is over. The carried cards themselves do not move.
 */
export function roomFor(
  columns: readonly ColumnBox[],
  carried: ReadonlySet<string>,
  slot: Slot | null,
  height: number,
): Map<string, number> {
  const room = new Map<string, number>();
  for (const column of columns) {
    let removed = 0;
    let index = 0;
    const opens = slot !== null && slot.column === column.key;
    for (const place of column.places) {
      if (carried.has(place.key)) {
        removed += place.height + column.gap;
        room.set(place.key, 0);
        continue;
      }
      const pushed = opens && index >= slot.index ? height + column.gap : 0;
      room.set(place.key, pushed - removed);
      index += 1;
    }
    for (const tail of column.tails)
      room.set(tail.key, (opens ? height + column.gap : 0) - removed);
  }
  return room;
}

/**
 * The height the board's lane needs while a card is carried: every column's content with the
 * carried cards taken out and the slot opened in its column, never less than it stood at the
 * lift. Wells stretch to the lane, so a column that becomes the tallest pushes them all.
 */
export function floorFor(
  columns: readonly ColumnBox[],
  carried: ReadonlySet<string>,
  slot: Slot | null,
  height: number,
  start: number,
): number {
  let need = start;
  for (const column of columns) {
    const removed = column.places
      .filter((place) => carried.has(place.key))
      .reduce((sum, place) => sum + place.height + column.gap, 0);
    const added = slot?.column === column.key ? height + column.gap : 0;
    need = Math.max(need, column.bottom - removed + added);
  }
  return need;
}

/** Where a column's slot stands, for the socket that shows it. */
export function slotBox(
  column: ColumnBox,
  carried: ReadonlySet<string>,
  index: number,
): { x: number; y: number; width: number } {
  const { tops } = slotTops(column, carried);
  return {
    x: column.left,
    y: tops[Math.min(index, tops.length - 1)] ?? column.listTop,
    width: column.width,
  };
}
