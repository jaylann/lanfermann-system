/**
 * Where the names of marks stand, written out beside their chips in a strip along a plot
 * (`MarkStrip`): in rows, each on one line, with a line from every chip down to its day.
 *
 * As the chips are (`layMarks`), they are laid out once for each of a few widths of the plot
 * (`NAME_TIERS`), of which a container query shows one (`chart-names`): nobody measures the plot, and
 * a server draws the final picture. How wide a name is it reads off a table of the letters' widths.
 *
 * Pure and server-safe.
 */

import { byTier, MARK, markWidth } from "./mark-layout";
import type { ChartMarker, MarkerFlag, MarkerSpan } from "./markers";

/** The narrowest plot of each tier, in px; `chart-names` in `chart.css` has the same ones. */
export const NAME_TIERS = [
  0, 560, 600, 640, 680, 730, 780, 840, 900, 960, 1000, 1060, 1120, 1200, 1300, 1400, 1500,
] as const;

/** The most marks that are named, and whose lines run through a plot at rest: more are a fence. */
export const MOST_NAMED = 12;

/** The measures of the rows, in px. */
export const NAME = {
  /** From one row to the next. */
  row: 30,
  /** The most rows: with more the names of a plot are a list of their own. */
  most: 4,
  /** From a chip to its name, and between the parts of a name. */
  gap: 8,
  part: 6,
  /** The least room between a name and the next chip in its row. */
  apart: 14,
  /** The least room between a name and a line that passes it; the letters below are a little wide. */
  clear: 3,
  /** How far a name may reach past the plot: over the numbers of its axis, and at its other end. */
  over: { start: 40, end: 8 },
  /** The least room between a chip and a line that passes it. */
  graze: 3.5,
  /** The furthest a chip stands aside for one. */
  aside: 7,
  /** From this near on the line of something that lasted would read as the length of what is named. */
  lasts: 24,
} as const;

/** How wide the letters are in `text-sm`, in px; any other is `LETTER`, or `WIDE` in a square script. */
const LETTERS: Record<number, string> = {
  3.2: "ijlI .,:;'",
  4.2: 'J"()/',
  5.2: "frt„“”",
  6.2: "1sxzL",
  8.2: "0689hnABKRSVÄ-+−",
  9.2: "CDGHNOQUÖÜ€&",
  10.2: "wM",
  11.2: "mW–",
  13.2: "%",
};
const LETTER = 7.2;
const WIDE = 14;
const WIDTHS = new Map(
  Object.entries(LETTERS).flatMap(([width, letters]) =>
    [...letters].map((letter) => [letter, Number(width)] as const),
  ),
);
/** About how wide a line of `text-sm` is, in px. */
export const textWidth = (text: string): number =>
  [...text].reduce(
    (sum, letter) =>
      sum + (WIDTHS.get(letter) ?? (letter.codePointAt(0)! >= 0x2e80 ? WIDE : LETTER)),
    0,
  );

/** What stands beside a chip: the marker's short name, or its whole label. */
export const nameOf = ({ short, label }: ChartMarker): string => short ?? label;

/** A mark with its name, in its place. */
export type NamedMark<M> = {
  /** The point it stands on, and that point's share of the width. */
  index: number;
  x: number;
  /** The one it names. */
  marker: M;
  /** What its chip shows: the marker and, on the first of a day, what counts for less there. */
  markers: readonly M[];
  /** Its row: 0 is the one next to the plot. */
  row: number;
  /** Its day as it is written beside its name. */
  date: string;
  /** The name stands before its chip, not after it. */
  before: boolean;
  /** How far its chip stands aside, in px, so that a line that passes does not graze it. */
  aside: number;
};

/** The names for one or more tiers, by their place in `NAME_TIERS`: none where they have no room. */
export type NameLayout<M> = {
  tiers: readonly number[];
  rows: number;
  names: readonly NamedMark<M>[];
};

type Listed = ChartMarker & { key: number; masked?: boolean };

/** A mark to be placed: half its chip and the length of its name, in px. */
type Item<M> = Pick<NamedMark<M>, "index" | "x" | "marker" | "markers" | "date"> & {
  half: number;
  long: number;
};

/** From where to where a name reaches on either side of its chip, in px from the chip's middle. */
const reachOf = ({ half, long }: { half: number; long: number }, before: boolean) => {
  const near = half + NAME.gap;
  return before ? { from: -near - long, to: -near } : { from: near, to: near + long };
};

/** Whether a line runs through a name on its way from `near` px beside the chip to `far`. */
const runsThrough = (near: number, far: number, name: { from: number; to: number }) =>
  Math.max(near, far) > name.from - NAME.clear && Math.min(near, far) < name.to + NAME.clear;

type Solution = { before: boolean[]; rows: number[] };

/** From where to where something lasted, as shares of the width. */
type Reach = { from: number; to: number };

/**
 * On which side each name stands and in which row, with the fewest rows and then the shortest lines;
 * undefined where some name has no place. A name that has one in a plot `from` px wide keeps it up
 * to `to` px: marks only move apart as it grows. `before` is how far it may reach past the plot's start.
 */
function solve<M>(
  items: readonly Item<M>[],
  {
    from,
    to,
    before: room,
    spans,
  }: { from: number; to: number; before: number; spans: readonly Reach[] },
): Solution | undefined {
  const all = items.map((_, one) => one);
  const at = items.map(({ x }) => x * from);
  const sides = [false, true];
  /** Whether the line of `line` would run through the name of `one`, anywhere in the tier. */
  const cuts = (line: number, one: number, before: boolean) => {
    const near = at[line]! - at[one]!;
    return line !== one && runsThrough(near, (near * to) / from, reachOf(items[one]!, before));
  };
  /** From the outer end of its name to that of its chip. */
  const box = (one: number, before: boolean) => {
    const name = reachOf(items[one]!, before);
    const { half } = items[one]!;
    return before
      ? { from: at[one]! + name.from, to: at[one]! + half }
      : { from: at[one]! - half, to: at[one]! + name.to };
  };
  const touch = (one: number, own: boolean, other: number, its: boolean) => {
    const [a, b] = [box(one, own), box(other, its)];
    return a.from - NAME.apart <= b.to && a.to + NAME.apart >= b.from;
  };
  // Sets of marks as bits: which lines cut a name, and which marks it touches in its row, for either
  // side of it; and whether it would leave the plot there.
  const bits = (those: readonly number[]) => those.reduce((set, one) => set | (1 << one), 0);
  const cut = sides.map((side) =>
    all.map((one) => bits(all.filter((line) => cuts(line, one, side)))),
  );
  const touched = sides.map((side) =>
    all.map((one) =>
      sides.map((its) =>
        bits(all.filter((other) => other !== one && touch(one, side, other, its))),
      ),
    ),
  );
  const out = sides.map((side) =>
    bits(
      all.filter((one) => {
        const { from: start, to: end } = box(one, side);
        return start < -room || end > from + NAME.over.end;
      }),
    ),
  );

  // Where something else that lasted begins or ends at a chip, on the side its name would stand: in
  // the row next to the plot the name would seem to last as long.
  const along = sides.map((side) =>
    bits(
      all.filter((one) =>
        spans.some(({ from: start, to: end }) => {
          const near = side ? at[one]! - end * from : start * from - at[one]!;
          return near > 0 && near < NAME.lasts;
        }),
      ),
    ),
  );

  let best: (Solution & { cost: number }) | undefined;
  const everyone = 2 ** items.length - 1;
  /** The names in their rows, those before their chips as bits; `apart` keeps some out of the first. */
  const place = (before: number, apart: number) => {
    const rows = new Array<number>(items.length).fill(0);
    let left = everyone;
    let row = 0;
    // From the plot up: a name goes into the lowest row where no line still to come cuts it.
    for (; left !== 0 && row < NAME.most; row++) {
      let taken = 0;
      for (const one of all) {
        if (!(left & (1 << one)) || (row === 0 && apart & (1 << one))) continue;
        const side = (before >> one) & 1;
        const beside = touched[side]![one]!;
        const near = (beside[0]! & ~before) | (beside[1]! & before);
        if (near & taken || cut[side]![one]! & left & ~taken) continue;
        taken |= 1 << one;
        rows[one] = row;
      }
      if (taken === 0) return;
      left &= ~taken;
    }
    if (left !== 0) return;
    // Then by habit, which is worth more than a lower row: after its chip, but before it towards the
    // end of the plot. A row of names that change sides is read in the wrong pairs.
    const odd = all.filter((one) => (((before >> one) & 1) === 1) !== items[one]!.x > 0.6).length;
    const beside = (along[0]! & ~before) | (along[1]! & before);
    const misread = all.filter((one) => rows[one] === 0 && beside & (1 << one)).length;
    const cost =
      row * 1000 + misread * 50 + rows.reduce((sum, each) => sum + each, 0) * 10 + odd * 12;
    if (!best || cost < best.cost)
      best = { cost, rows, before: all.map((one) => ((before >> one) & 1) === 1) };
  };
  for (let before = 0; before <= everyone; before++) {
    if (out[1]! & before || out[0]! & ~before) continue;
    place(before, 0);
    const beside = (along[0]! & ~before) | (along[1]! & before);
    if (beside) place(before, beside);
  }
  return best;
}

/**
 * How far each chip gives way to the nearest line that comes past it from a row further off: aside,
 * clear of it, or where it is too close for that a little over it, so that it comes out of the flat
 * underside. Between the two it would graze the round end. Its name goes with it, so it stays where
 * that would take the name onto a line, or further past the plot than it may reach (`room`).
 */
function asides<M>(
  items: readonly Item<M>[],
  { rows, before }: Solution,
  { from, to, room }: { from: number; to: number; room: number },
): number[] {
  return items.map((item, one) => {
    const { x, half } = item;
    const flat = half - MARK.round;
    const passing = items.filter((_, other) => rows[other]! > rows[one]!);
    const near = passing
      .map((other) => (x - other.x) * from)
      .filter((apart) => Math.abs(apart) > flat && Math.abs(apart) < half + NAME.graze)
      .toSorted((a, b) => Math.abs(a) - Math.abs(b))[0];
    if (near === undefined) return 0;
    const wanted = half + NAME.graze - Math.abs(near);
    const aside = Math.sign(near) * (wanted <= NAME.aside ? wanted : flat - Math.abs(near));
    const name = reachOf(item, before[one]!);
    const moved = { from: name.from + aside, to: name.to + aside };
    const out = x * from + moved.from < -room || x * from + moved.to > from + NAME.over.end;
    const cut = passing.some(({ x: line }) =>
      runsThrough((line - x) * from, (line - x) * to, moved),
    );
    return out || cut ? 0 : aside;
  });
}

/**
 * The names of a plot's marks, for every width: beside their chips, or none where one of them has no
 * room, so a reader never sees some named and wonders about the rest. Tiers that come out the same
 * share a layout. `flags` are the days with a chip, `dateOf` writes the day of one of their markers,
 * `others` is what counts for less on a day, `spans` what lasted, and `before` how far a name may
 * reach past the plot's start.
 */
export function layNames<M extends Listed>(
  flags: readonly MarkerFlag<M>[],
  xs: readonly number[],
  dateOf: (marker: M, index: number) => string,
  {
    others = () => [],
    before = NAME.over.start,
    spans = [],
  }: {
    others?: (index: number) => readonly M[];
    before?: number;
    spans?: readonly MarkerSpan<M>[];
  } = {},
): NameLayout<M>[] {
  const items = flags.flatMap(({ index, markers }) =>
    markers.map((marker, order): Item<M> => {
      const own = order === 0 ? [marker, ...others(index)] : [marker];
      const value = marker.masked ? "000000" : marker.value;
      const date = dateOf(marker, index);
      return {
        ...{ index, x: xs[index]!, marker, markers: own, date },
        // What it did stands with its name, not in its chip.
        half: markWidth(own.map((one) => ({ ...one, value: undefined }))) / 2,
        long:
          textWidth(nameOf(marker)) +
          NAME.part +
          textWidth(date) +
          (value === undefined ? 0 : textWidth(value) + NAME.part),
      };
    }),
  );
  const reaches = spans.map(({ from, to }) => ({ from: xs[from]!, to: xs[to]! }));
  const lay = (width: number, tier: number) => {
    const fits = width > 0 && items.length > 0 && items.length <= MOST_NAMED;
    const plot = { from: width, to: NAME_TIERS[tier + 1] ?? width * 1.3 };
    const found = fits ? solve(items, { ...plot, before, spans: reaches }) : undefined;
    const aside = found ? asides(items, found, { ...plot, room: before }) : [];
    const names = found
      ? items
          .map(({ index, x, marker, markers, date }, one) => ({
            ...{ index, x, marker, markers, date },
            ...{ row: found.rows[one]!, before: found.before[one]!, aside: aside[one]! },
          }))
          // The furthest first, so that its line lies behind the chips it passes.
          .toSorted((a, b) => b.row - a.row)
      : [];
    return { rows: found ? Math.max(...found.rows) + 1 : 0, names };
  };
  const keyOf = ({ names }: { names: readonly NamedMark<M>[] }) =>
    names
      .map(({ marker, row, before, aside }) => [marker.key, row, before, aside.toFixed(1)].join())
      .join(" ");
  return byTier(NAME_TIERS, lay, keyOf).map(({ tiers, layout }) => ({ tiers, ...layout }));
}
