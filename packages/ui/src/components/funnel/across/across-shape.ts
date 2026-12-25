import { fixed } from "@/internal/chart/fixed";

import { CORNER, ROUND, TONGUE } from "../river-shape";

/**
 * The outlines of a `FunnelRiver` that runs across, as CSS `shape()`: along the river in shares of a
 * column and px, across it in whole px. A section is one outline with its tongue, drawn as an edge
 * and a face a pixel inside it, as in `river-shape.ts`, which this one is turned on its side; and
 * `turned` it runs down, where the figure has no room across.
 *
 * Every outline of one kind has the same commands, whatever it draws, so CSS moves one into another
 * when the numbers change. Pure and server-safe.
 */

/** A place along a column: a share of its length, and px. */
export type Along = readonly [share: number, px: number];
/** A stream at a place: its two banks, in px from the water's upper edge. */
export type Band = readonly [number, number];

/** So many px behind a column's line. */
export const px = (value: number): Along => [0, value];
/** So many px behind the next one. */
export const past = (value: number): Along => [1, value];

/**
 * A piece's box: from 2px before its line (that much lies under the section before) to `past` px
 * behind the next one (12, where a tongue reaches), and from 2px over the water's edge to `below` px
 * under the cell it stands in (2). What is outside of it is not painted, and a line that lies on its
 * side is cut thin where that is no whole pixel. Running down, a cell is as wide as the figure and
 * its water never at the far side: a box that went past it there would make the page scroll.
 */
export const pieceBox = { before: 2, past: 12, over: 2, below: 2 } as const;
export type Reach = { past?: number | undefined; below?: number | undefined };

/**
 * How far the stream of a row reaches under its cell, which is `tall` px high and ends where the row
 * begins: to where it runs beside its words, or to its `slice` of the river, which lies lower where
 * the rows add up to less than the river.
 */
export const reachOf = (tall: number, row: Band, slice: Band): Reach => ({
  below: Math.max(row[1], slice[1] - tall) + pieceBox.below,
});

const reaching = ({ past: more = pieceBox.past, below }: Reach = {}, turned: boolean) =>
  [more, below ?? (turned ? 0 : pieceBox.below)] as const;

/** That box in its cell, as CSS `inset`. `turned`: the river runs down. */
export const insetOf = (reach?: Reach, turned = false) => {
  const [more, below] = reaching(reach, turned);
  const [right, bottom] = turned ? [below, more] : [more, below];
  const [top, left] = turned ? [pieceBox.before, pieceBox.over] : [pieceBox.over, pieceBox.before];
  return [top, right, bottom, left].map((far) => `${-far}px`).join(" ");
};

/** How far a circle's handle stands from the other end of its quarter (`ROUND`). */
const CURVE = 1 - ROUND;

export const wideOf = (band: Band) => band[1] - band[0];
/** How far past its line a stream's tongue reaches. */
export const tongueOf = (band: Band) => Math.min(TONGUE.most, TONGUE.share * wideOf(band));

const calc = (share: number, rest: number) =>
  share === 0 ? `${fixed(rest)}px` : `calc(${fixed(share * 100)}% + ${fixed(rest)}px)`;

type Point = (x: Along, y: number) => string;
/**
 * The river runs across, or down: then along is down and across is to the right. `hangs`: counted
 * from the lower end of its cell, as the words stand that a stream leads to, however high they are.
 */
const pointOf = (turned: boolean, reach?: Reach, hangs = false): Point => {
  const [more, below] = reaching(reach, turned);
  const { before, over } = pieceBox;
  const along = ([share, rest]: Along) => calc(share, before - share * (before + more) + rest);
  const across = (y: number) => (hangs ? calc(1, y - below) : calc(0, y + over));
  return (x, y) => (turned ? `${across(y)} ${along(x)}` : `${along(x)} ${across(y)}`);
};
const plus = ([share, more]: Along, size: number): Along => [share, more + size];
const half = (a: Along, b: Along): Along => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

/** A stream along its column. */
export type Piece = {
  from: Band;
  to: Band;
  start: Along;
  end: Along;
  /** Between which places it bends from one band to the other. */
  bend?: readonly [Along, Along] | undefined;
  /** About how long that bend is, in px: how steep it is hangs on it. */
  long?: number | undefined;
  /** As wide on its slant as on the level: for an arm, which else runs thin where it is steep. */
  even?: boolean | undefined;
  /** `flat` under what is drawn before it. */
  head: "round" | "flat";
  /**
   * How it ends: with a tongue on what follows, square where something leaves from its corner, round
   * where it is over, or `open` into a piece that goes on with it.
   */
  foot: "tongue" | "square" | "round" | "open";
  /** Which of the two bands is counted from the lower end of its cell. */
  hangs?: "from" | "to" | "both" | undefined;
  /** About how high that cell is, in px: a bank's edge is as thick on a slant for it (`shift`). */
  tall?: number | undefined;
  reach?: Reach | undefined;
  turned?: boolean | undefined;
};

/** How far the handles of a line stand off that runs a pixel beside a bank and as far from it all along. */
export const slant = (climb: number, long: number) =>
  Math.tan(Math.atan((2 * climb) / long) / 2) / 0.75;

const pointsOf = ({ hangs, reach, turned = false }: Piece) =>
  [
    pointOf(turned, reach, hangs === "from" || hangs === "both"),
    pointOf(turned, reach, hangs === "to" || hangs === "both"),
  ] as const;

/** The least a stream is that counts anything, in px. */
export const THREAD = 2;
/**
 * A band `inset` px inside its edge. A thread is all edge, also where it is a pixel wider for the line
 * it shares with its neighbour: a face in it would be a gap between two lines.
 */
const insideOf =
  (inset: 0 | 1, isThread: boolean) =>
  ([a, b]: Band): Band => {
    const by = inset * (isThread ? (b - a) / 2 : Math.min(1, (b - a) / 2));
    return [a + by, b - by];
  };

/** The outline of a stream: its edge (`inset` 0), or the face inside it (1). */
export function pieceShape(piece: Piece, inset: 0 | 1): string {
  const { from, to, start, end, head, foot, long = 120, even = false } = piece;
  const { hangs, tall = 0 } = piece;
  const [first, last] = pointsOf(piece);
  const [bendA, bendB] = piece.bend ?? [end, end];
  const wides = [wideOf(from), wideOf(to)] as const;
  const inner = insideOf(inset, Math.min(...wides) <= THREAD && Math.max(...wides) <= THREAD + 1);
  const [t0, b0] = inner(from);
  const [t1, b1] = inner(to);
  const round = (is: boolean, wide: number) =>
    is ? Math.max(0, Math.min(CORNER - inset, wide / 2)) : 0;
  const rHead = round(head === "round", b0 - t0);
  const rFoot = round(foot === "round", b1 - t1);
  // Flat, its face reaches a pixel further than its edge, so none of the edge shows at the cut.
  const x0 = plus(start, head === "round" ? inset : 1 - inset - pieceBox.before);
  // Open, it runs on into what is drawn after it, without an edge between the two.
  const x1 = plus(end, foot === "open" ? inset : -inset);
  const tip = plus(x1, foot === "tongue" ? tongueOf(to) : 0);
  const at = (f: number) => t1 + (b1 - t1) * f;

  // A line beside another one is as far from it on a slant where its handles are shifted by this.
  const middle = half(bendA, bendB);
  const room = Math.max(0, (bendB[0] - bendA[0]) * long + bendB[1] - bendA[1]) / 2;
  const hung = hangs === "from" ? -tall : hangs === "to" ? tall : 0;
  const shift = (bank: 0 | 1) => {
    const out = even ? Math.min(wideOf(from), wideOf(to)) / 2 - inset : -inset;
    const by = out * slant(hung + to[bank] - from[bank], long) * (bank === 0 ? 1 : -1);
    return plus(middle, Math.max(-room, Math.min(room, by)));
  };
  const [top, low] = [shift(0), shift(1)];

  return `shape(${[
    `from ${first(plus(x0, rHead), t0)}`,
    `line to ${first(bendA, t0)}`,
    `curve to ${last(bendB, t1)} with ${first(top, t0)} / ${last(top, t1)}`,
    `line to ${last(plus(x1, -rFoot), t1)}`,
    ...(foot === "tongue"
      ? [
          `curve to ${last(tip, at(0.3))} with ${last(x1, at(0.1))} / ${last(tip, at(0.2))}`,
          `line to ${last(tip, at(0.7))}`,
          `curve to ${last(x1, b1)} with ${last(tip, at(0.8))} / ${last(x1, at(0.9))}`,
        ]
      : [
          `curve to ${last(x1, t1 + rFoot)} with ${last(plus(x1, -rFoot * ROUND), t1)} / ${last(x1, t1 + rFoot * ROUND)}`,
          `line to ${last(x1, b1 - rFoot)}`,
          `curve to ${last(plus(x1, -rFoot), b1)} with ${last(x1, b1 - rFoot * ROUND)} / ${last(plus(x1, -rFoot * ROUND), b1)}`,
        ]),
    `line to ${last(bendB, b1)}`,
    `curve to ${first(bendA, b0)} with ${last(low, b1)} / ${first(low, b0)}`,
    `line to ${first(plus(x0, rHead), b0)}`,
    `curve to ${first(x0, b0 - rHead)} with ${first(plus(x0, rHead * ROUND), b0)} / ${first(x0, b0 - rHead * ROUND)}`,
    `line to ${first(x0, t0 + rHead)}`,
    `curve to ${first(plus(x0, rHead), t0)} with ${first(x0, t0 + rHead * ROUND)} / ${first(plus(x0, rHead * ROUND), t0)}`,
    "close",
  ].join(", ")})`;
}

/** The light that what lies under a tongue catches along it: a line of a pixel, as long as the cut. */
export function lightShape(band: Band, end: Along, turned = false): string {
  const point = pointOf(turned);
  const deep = tongueOf(band);
  const [t, b] = band;
  const y = (f: number) => t + (b - t) * f;
  const side = (more: number) => plus(end, more);
  const tip = (more: number) => plus(end, deep + more);
  return `shape(${[
    `from ${point(side(0), t)}`,
    `curve to ${point(tip(0), y(0.3))} with ${point(side(0), y(0.1))} / ${point(tip(0), y(0.2))}`,
    `line to ${point(tip(0), y(0.7))}`,
    `curve to ${point(side(0), b)} with ${point(tip(0), y(0.8))} / ${point(side(0), y(0.9))}`,
    `line to ${point(side(1), b)}`,
    `curve to ${point(tip(1), y(0.7))} with ${point(side(1), y(0.9))} / ${point(tip(1), y(0.8))}`,
    `line to ${point(tip(1), y(0.3))}`,
    `curve to ${point(side(1), t)} with ${point(tip(1), y(0.2))} / ${point(side(1), y(0.1))}`,
    "close",
  ].join(", ")})`;
}

/**
 * The part of a piece's box between two banks: a tongue lies on more than one stream where some
 * leave, and each catches a light of its own. Its own edges stay dark, so it ends a pixel inside,
 * but for a bank where the light `goesOn`, on the stream beside it.
 */
export function stripShape(
  [a, b]: Band,
  turned = false,
  [over, under]: readonly [over: boolean, under: boolean] = [false, false],
): string {
  const first = `${fixed(a + (over ? 0 : 1) + pieceBox.over)}px`;
  const last = `calc(100% - ${fixed(b - (under ? 0 : 1) + pieceBox.over)}px)`;
  return turned ? `inset(0 ${last} 0 ${first})` : `inset(${first} 0 ${last} 0)`;
}

/** Where two streams meet that cross their line as one water: the edge between them runs on to its end. */
export function seamShape(band: Band, y: number, turned = false): string {
  const place = (y - band[0]) / wideOf(band);
  const t = Math.min(1, Math.max(0, Math.min(place, 1 - place) / 0.3));
  const point = pointOf(turned);
  const [near, far] = [past(-4), past(tongueOf(band) * (3 * t ** 2 - 2 * t ** 3))];
  return `polygon(${[point(near, y - 1), point(far, y - 1), point(far, y), point(near, y)].join(", ")})`;
}

/** A stream that turns off: along with the river, round a quarter, and off to its words. */
export type Fall = {
  /** The slice of the river it is, at the line it leaves from. */
  from: Band;
  /** Where it runs once it has turned: from here on, along the river, `wide` px. */
  at: Along;
  wide: number;
  /** How far across it reaches. */
  to: number;
  /** That is counted from the lower end of its cell, however high the words are that it passes. */
  hangs?: boolean | undefined;
  /** The radius of its inner bank. */
  inner: number;
  /** It comes from its words instead, and joins the river at the next line. */
  joins?: boolean | undefined;
  reach?: Reach | undefined;
  turned?: boolean | undefined;
};

/** Places along such a stream, by how far they are from its near bank (the one its line is on). */
const offOf =
  ({ at, wide, joins = false }: Fall) =>
  (more: number): Along =>
    joins ? plus(at, wide - more) : plus(at, more);

/** The outline of such a stream: its edge (`inset` 0), or the face inside it (1). */
export function fallShape(piece: Fall, inset: 0 | 1): string {
  const { from, wide, to, inner: radius, joins = false, hangs, reach, turned = false } = piece;
  const point = pointOf(turned, reach);
  const low = pointOf(turned, reach, hangs);
  const off = offOf(piece);
  const inner = insideOf(inset, wide <= THREAD && wideOf(from) <= THREAD + 1);
  const [[t, b], [l, r]] = [inner(from), inner([0, wide])];
  const start = joins ? past(inset) : px(1 - inset - pieceBox.before);
  const under = from[1] + radius;
  const corner = Math.max(0, Math.min(CORNER - inset, (r - l) / 2));
  const foot = to - inset;
  return `shape(${[
    `from ${point(start, t)}`,
    `line to ${point(off(-radius), t)}`,
    `curve to ${point(off(r), under)} with ${point(off(-radius + (r + radius) * CURVE), t)} / ${point(off(r), under - (under - t) * CURVE)}`,
    `line to ${low(off(r), foot - corner)}`,
    `curve to ${low(off(r - corner), foot)} with ${low(off(r), foot - corner * ROUND)} / ${low(off(r - corner * ROUND), foot)}`,
    `line to ${low(off(l + corner), foot)}`,
    `curve to ${low(off(l), foot - corner)} with ${low(off(l + corner * ROUND), foot)} / ${low(off(l), foot - corner * ROUND)}`,
    `line to ${point(off(l), under)}`,
    `curve to ${point(off(-radius), b)} with ${point(off(l), under - (under - b) * CURVE)} / ${point(off(-radius + (l + radius) * CURVE), b)}`,
    `line to ${point(start, b)}`,
    "close",
  ].join(", ")})`;
}

/** For a browser without `shape()`: a stream cut straight, and one that turns off at a slant. */
export function pieceCorners(piece: Piece): string {
  const { from, to, start, end, bend } = piece;
  const [first, last] = pointsOf(piece);
  const [a, b] = bend ?? [end, end];
  return `polygon(${[
    first(start, from[0]),
    first(a, from[0]),
    last(b, to[0]),
    last(end, to[0]),
    last(end, to[1]),
    last(b, to[1]),
    first(a, from[1]),
    first(start, from[1]),
  ].join(", ")})`;
}
export function fallCorners(piece: Fall): string {
  const { from, wide, to, inner, joins, hangs, reach, turned = false } = piece;
  const point = pointOf(turned, reach);
  const low = pointOf(turned, reach, hangs);
  const off = offOf(piece);
  const start = joins ? past(0) : px(0);
  return `polygon(${[
    point(start, from[0]),
    point(off(-inner), from[0]),
    point(off(wide), from[1] + inner),
    low(off(wide), to),
    low(off(0), to),
    point(off(0), from[1] + inner),
    point(off(-inner), from[1]),
    point(start, from[1]),
  ].join(", ")})`;
}

/** Whether a dashed stream is so thin that its two edges would touch: it is one line then, 2px thick. */
export const isLine = (wide: number) => wide <= 4;

/** A dash and a gap, in px. */
export const DASH = 3;
/** A dashed path about so long, taken for one that begins and ends with a whole dash (`pathLength`). */
export const wholeDashes = (long: number) =>
  Math.max(1, Math.round((long + DASH) / (2 * DASH))) * 2 * DASH - DASH;
/** About as long as a quarter of an ellipse is. */
const quarter = (a: number, b: number) => (Math.PI / 2) * Math.sqrt((a * a + b * b) / 2);

/**
 * Those who still wait turn off as a `Fall` does, with a dashed edge and no water: the `d` of a path
 * in px, along the river from where the stream runs once it has turned, and how `long` it is taken
 * for (`wholeDashes`). It leads back `lead` px towards the line it leaves from, `banks` px across.
 * `along`: another dashed line runs beside its outer bank up to the bend, which begins there then, or
 * the two would make a solid one.
 */
export function waitingLine(
  { from: [a, b], wide, to, inner, turned = false }: Omit<Fall, "at">,
  lead: number,
  along = false,
): { d: string; long: number; banks: number[] } {
  const point = (x: number, y: number) =>
    turned ? `${fixed(y)} ${fixed(x)}` : `${fixed(x)} ${fixed(y)}`;
  /** A quarter of a circle, to the right hand seen along the river, or to the left. */
  const arc = (radius: number, right: boolean, x: number, y: number) =>
    `A${fixed(radius)} ${fixed(radius)} 0 0 ${right !== turned ? 1 : 0} ${point(x, y)}`;
  const straight = Math.max(0, lead - inner);
  if (isLine(wide)) {
    const [x, y] = [Math.round(wide / 2), Math.round((a + b) / 2)];
    const radius = inner + x;
    return {
      d: `M${point(-lead, y)}L${point(-inner, y)}${arc(radius, true, x, y + radius)}L${point(x, to)}`,
      long: wholeDashes(straight + quarter(radius, radius) + to - y - radius),
      banks: [y],
    };
  }
  const [near, far, foot, under] = [0.5, wide - 0.5, to - 0.5, b + inner];
  const [out, inside] = [inner + wide - 0.5, inner + 0.5];
  // A slice can be a pixel wider than its stream, for the line it shares with the one beside it.
  const [outer, deep] = [a + 0.5, under - a - 0.5];
  const bend = `A${turned ? `${deep} ${out}` : `${out} ${deep}`} 0 0 ${turned ? 0 : 1} ${point(far, under)}`;
  // Beside a dashed line it begins where the bend has left that one by the pixel it is wide.
  const left = out * Math.sin(Math.acos(1 - 1 / deep));
  const first = along
    ? `M${point(left - inner, outer + 1)}${bend}`
    : `M${point(-lead, outer)}L${point(-inner, outer)}${bend}`;
  const round = Math.min(CORNER, (far - near) / 2);
  const falls = 2 * (foot - round - under) + far - near - 2 * round + 2 * quarter(round, round);
  const comes = along ? quarter(out, deep) - left : straight + quarter(out, deep);
  return {
    d:
      `${first}L${point(far, foot - round)}` +
      `${arc(round, true, far - round, foot)}L${point(near + round, foot)}` +
      `${arc(round, true, near, foot - round)}` +
      `L${point(near, under)}${arc(inside, false, -inner, b - 0.5)}L${point(-lead, b - 0.5)}`,
    long: wholeDashes(comes + falls + quarter(inside, inside) + straight),
    banks: along ? [b - 0.5] : [b - 0.5, outer],
  };
}

/**
 * The same where it hangs from its words and nobody knows how far they are (`Fall.hangs`): the two
 * bends that lead out of the river, each to where it runs straight down (`falls`, at an `x`, from a
 * `y` on), and the `foot` that closes it, counted from `FOOT` px over the lower end of its cell.
 */
export function waitingDrop(
  { from: [a, b], wide, inner }: Pick<Fall, "from" | "wide" | "inner">,
  lead: number,
  along = false,
): { bends: Dashed[]; falls: { x: number; y: number }[]; foot: Dashed | null } {
  const comes = Math.max(0, lead - inner);
  if (isLine(wide)) {
    const [x, y] = [Math.round(wide / 2), Math.round((a + b) / 2)];
    const radius = inner + x;
    const d = `M${-lead} ${y}L${-inner} ${y}A${radius} ${radius} 0 0 1 ${x} ${y + radius}`;
    const long = wholeDashes(comes + quarter(radius, radius));
    return { bends: [{ d, long }], falls: [{ x, y: y + radius }], foot: null };
  }
  const [near, far, under] = [0.5, wide - 0.5, b + inner];
  const [out, inside] = [inner + wide - 0.5, inner + 0.5];
  const [outer, deep] = [a + 0.5, under - a - 0.5];
  // Beside a dashed line it begins where the bend has left that one by the pixel it is wide.
  const left = along ? out * Math.sin(Math.acos(1 - 1 / deep)) : 0;
  const bend = `A${fixed(out)} ${fixed(deep)} 0 0 1 ${far} ${under}`;
  const start = along
    ? `M${fixed(left - inner)} ${outer + 1}`
    : `M${-lead} ${outer}L${-inner} ${outer}`;
  const round = Math.min(CORNER, (far - near) / 2);
  const corner = `A${round} ${round} 0 0 1`;
  return {
    bends: [
      { d: start + bend, long: wholeDashes((along ? 0 : comes) + quarter(out, deep) - left) },
      {
        d: `M${-lead} ${b - 0.5}L${-inner} ${b - 0.5}A${inside} ${inside} 0 0 1 ${near} ${under}`,
        long: wholeDashes(comes + quarter(inside, inside)),
      },
    ],
    falls: [far, near].map((x) => ({ x, y: under })),
    foot: {
      d:
        `M${far} ${FOOT - 0.5 - round}${corner} ${far - round} ${FOOT - 0.5}` +
        `L${near + round} ${FOOT - 0.5}${corner} ${near} ${FOOT - 0.5 - round}`,
      long: wholeDashes(far - near - 2 * round + 2 * quarter(round, round)),
    },
  };
}
/** A dashed path, and how long it is taken for (`wholeDashes`). */
export type Dashed = { d: string; long: number };
/** So much of such a stream is its foot, in px: the corners it ends in. */
export const FOOT = CORNER + 0.5;

/** A bank of an arm: between which places it bends, and how far it falls there, in px. */
export type Bank = {
  bend: readonly [number, number];
  tall: number;
  /** How far its handles stand off the middle. */
  shift: number;
};
/** The least a bank runs on along the river where it begins to bend, in px. */
const SOFT = 8;
/**
 * The two banks of an arm, `even` as a `Piece` is, that falls from one band to another under the one
 * `beside` it.
 */
export function banksOf(
  from: Band,
  to: Band,
  bend: readonly [number, number],
  even: boolean,
  beside?: Bank,
): readonly [Bank, Bank] {
  const long = bend[1] - bend[0];
  const offOf = (at: 0 | 1) =>
    even ? (wideOf(to) / 2) * slant(to[at] - from[at], long) * (at === 0 ? 1 : -1) : 0;
  // It falls as early as the one over it, or it would cross that one on its way.
  const early = beside ? beside.shift - offOf(0) : 0;
  // However early, it leaves along the river and not with a corner.
  const most = Math.max(0, long / 2 - SOFT);
  const bank = (at: 0 | 1): Bank => ({
    bend,
    tall: to[at] - from[at],
    shift: Math.max(-most, Math.min(most, offOf(at) + early)),
  });
  return [bank(0), bank(1)];
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** The handles of a bank as a cubic, along and across. */
const cubic = ({ bend: [a, b], shift }: Bank) => {
  const x = (a + b) / 2 + shift;
  return [
    [a, 0],
    [x, 0],
    [x, 1],
    [b, 1],
  ] as const;
};
const cubicAt = (points: readonly (readonly [number, number])[], t: number) => {
  let all = points;
  while (all.length > 1) {
    all = all.slice(1).map((next, i) => [mix(all[i]![0], next[0], t), mix(all[i]![1], next[1], t)]);
  }
  return all[0]!;
};

/**
 * The `d` of a bank as a dashed line, `long` px along and one across, however high it is drawn. It
 * leads back from the arm's end, where its dashes meet those round the corner. Beside another one
 * that leaves from the same place it ends where it is no longer 3px clear of it, or its dashes would
 * look out from under the water there.
 */
export function bankLine(bank: Bank, long: number, beside?: Bank): string {
  const own = cubic(bank);
  let from = 0;
  if (beside) {
    const other = cubic(beside);
    const steps = Array.from({ length: 49 }, (_, i) => i / 48);
    const line = steps.map((t) => cubicAt(other, t)).map(([x, y]) => [x, y * beside.tall] as const);
    from =
      steps.find((t) => {
        const [x, y] = cubicAt(own, t);
        return line.every(([a, b]) => Math.hypot(x - a, y * bank.tall - b) >= 3);
      }) ?? 1;
  }
  // The rest of a cubic from a place on it on is a cubic too.
  const [, p1, p2, p3] = own;
  const rest = [p3, cubicAt([p2, p3], from), cubicAt([p1, p2, p3], from), cubicAt(own, from)];
  const [end, ...text] = rest.map(([x, y]) => `${fixed(x)} ${Math.round(y * 1e4) / 1e4}`);
  return `M${fixed(long)} 1L${end}C${text.join(" ")}${from === 0 ? "H0" : ""}`;
}
