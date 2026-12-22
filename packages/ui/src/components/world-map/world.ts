import { type HeatStep, heatStepBounds, heatStepOf } from "@/components/heatmap/heat-scale";

import { HEIGHT, outlines, points, WIDTH } from "./outlines.generated";

/**
 * What the `WorldMap` works out: which countries it can show, which bring something, the part of
 * the world a narrow map frames and which country a finger meant. No React, so the tests read it
 * directly. It imports the outlines (71 KB, 26 KB gzipped): only the entry
 * `@lanfermann/ui/world-map` may import it, never the library's main one.
 */

export { HEIGHT, WIDTH };

/** A part of the map, in units of its box (1000 wide). */
export type Box = readonly [left: number, top: number, right: number, bottom: number];

/** A country as the map can draw it. */
export type Place = {
  /** Its ISO 3166-1 alpha-2 code, in capitals. */
  code: string;
  /** Its outline; without one it is too small for this scale and is a mark where it lies. */
  d?: string;
  /** The box of its largest part (France without Guiana); a point's has no size. */
  box: Box;
  /** The middle of that box. */
  at: readonly [x: number, y: number];
  /** So small that a mark has to stand for it: a point, or an outline smaller than the mark. */
  marked: boolean;
};

/**
 * The longer side of an outline's box up to which a mark stands on it, in units: on a map 800px
 * wide such a country (Luxembourg, Lebanon, Kosovo) is under 5px, less than the mark itself.
 */
const MARKED_SIZE = 6;

const sizeOf = ([left, top, right, bottom]: Box): number => Math.max(right - left, bottom - top);

/**
 * Every country the map knows, by its code. A `Map`, so a code that happens to be the name of
 * something every object has (`constructor`) finds no country.
 */
export const PLACES: ReadonlyMap<string, Place> = new Map(
  [
    ...outlines.map(([code, d, box]): Place => {
      const [left, top, right, bottom] = box;
      const at = [(left + right) / 2, (top + bottom) / 2] as const;
      return { code, d, box, at, marked: sizeOf(box) <= MARKED_SIZE };
    }),
    ...points.map(([code, x, y]): Place => ({ code, box: [x, y, x, y], at: [x, y], marked: true })),
  ].map((place) => [place.code, place]),
);

// --- the amounts --------------------------------------------------------------------------------

/** The least a figure by country says of one: its code and how much. */
type Amount = { code: string; value: number | null };

/** A code as the map reads it: „de“ and „ DE“ are Germany as „DE“ is. */
export const codeOf = (code: string): string => code.trim().toUpperCase();

/** A country's figure: nothing where there is none or it is no number. */
export const amountOf = (value: number | null | undefined): number =>
  value != null && Number.isFinite(value) ? value : 0;

export type Tally<Row> = {
  /** Every row by its code. A code given twice is one country: its first row, both amounts. */
  rows: ReadonlyMap<string, { row: Row; value: number }>;
  /** The countries on the map with an amount, the one with the most first. */
  ranked: readonly string[];
  /** The codes with an amount that the map has no place for, the one with the most first. */
  elsewhere: readonly string[];
};

export function tallyOf<Row extends Amount>(data: readonly Row[]): Tally<Row> {
  const rows = new Map<string, { row: Row; value: number }>();
  for (const row of data) {
    const code = codeOf(row.code);
    const found = rows.get(code);
    if (found) found.value += amountOf(row.value);
    else rows.set(code, { row, value: amountOf(row.value) });
  }
  // Equal amounts by code and not by name: a name can sort differently on the server and in the
  // browser, which would then hydrate into another order.
  const counted = [...rows]
    .filter(([, { value }]) => value !== 0)
    .sort(([a, one], [b, other]) => other.value - one.value || (a < b ? -1 : 1))
    .map(([code]) => code);
  return {
    rows,
    ranked: counted.filter((code) => PLACES.has(code)),
    elsewhere: counted.filter((code) => !PLACES.has(code)),
  };
}

/**
 * The step of the heat scale each amount is drawn in: the scale's quartiles, except that the most
 * always takes the strongest. Between a hundred cells it does anyway; of one or three countries a
 * quartile would leave it in a pale step, and one country that brings everything in the palest.
 */
export function stepsOf(amounts: readonly number[]): HeatStep[] {
  const bounds = heatStepBounds(amounts);
  const most = Math.max(...amounts);
  return amounts.map((amount) => (amount > 0 && amount === most ? 4 : heatStepOf(amount, bounds)));
}

// --- the frame ----------------------------------------------------------------------------------

/** The share of the whole that the framed countries bring together. */
const FRAME_SHARE = 0.75;
/** The least a frame shows, about Europe's width: a country keeps its neighbours. */
const FRAME_LEAST = 240;
/** The most: a frame wider than this part of the world would hardly enlarge it. */
const FRAME_MOST = 0.6;
/** The room around the framed countries, on each side, as a share of their box. */
const FRAME_ROOM = 0.1;
/** What stands around a point, so that a frame of one alone has a box to go by. */
const POINT_ROOM = 6;

const within = (value: number, least: number, most: number): number =>
  Math.min(Math.max(value, least), most);

/**
 * The part of the world a narrow map shows: the countries that together bring most of the amount,
 * the largest first, with room around them, in the map's own proportions (so it keeps its height)
 * and inside the world. `null` where that is most of the world anyway, or no country has an
 * amount: then the whole world is shown.
 */
export function frameOf(ranked: readonly string[], valueOf: (code: string) => number): Box | null {
  // What is below zero (refunds) takes no part: a frame shows where the amount comes from.
  const bringing = ranked.flatMap((code) => {
    const place = PLACES.get(code);
    return place && valueOf(code) > 0 ? [{ place, value: valueOf(code) }] : [];
  });
  if (bringing.length === 0) return null;
  const enough = bringing.reduce((sum, { value }) => sum + value, 0) * FRAME_SHARE;
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  let counted = 0;
  for (const { place, value } of bringing) {
    const room = place.d === undefined ? POINT_ROOM : 0;
    left = Math.min(left, place.box[0] - room);
    top = Math.min(top, place.box[1] - room);
    right = Math.max(right, place.box[2] + room);
    bottom = Math.max(bottom, place.box[3] + room);
    counted += value;
    if (counted >= enough) break;
  }
  const roomy = 1 + 2 * FRAME_ROOM;
  const width = Math.max(
    (right - left) * roomy,
    ((bottom - top) * roomy * WIDTH) / HEIGHT,
    FRAME_LEAST,
  );
  if (width > WIDTH * FRAME_MOST) return null;
  const height = (width * HEIGHT) / WIDTH;
  const x = within((left + right - width) / 2, 0, WIDTH - width);
  const y = within((top + bottom - height) / 2, 0, HEIGHT - height);
  return [x, y, x + width, y + height];
}

/** How much a frame enlarges the world. */
export const zoomOf = (frame: Box): number => WIDTH / (frame[2] - frame[0]);

/** The CSS `transform` that fills the map's box with `frame`. */
export function transformOf(frame: Box): string {
  const [left, top] = frame;
  const round = (value: number) => Math.round(value * 1000) / 1000;
  return `scale(${round(zoomOf(frame))}) translate(${round(-left)}px, ${round(-top)}px)`;
}

// --- a finger -----------------------------------------------------------------------------------

/** How far from a small country a finger may land and still mean it, in px: a target of 44px. */
const REACH = 22;
/**
 * The same where it landed on a country with an amount, and the size from which such a country can
 * be hit at all: what is smaller than this is meant by a finger beside it.
 */
const REACH_OVER = 10;

/**
 * The country a finger meant that landed at `at` (in units of the map) `on` a country's outline or
 * on none. A country with an amount that is large enough to be hit is meant where it is hit, but
 * for a tiny one or a mark right beside the finger: Germany's middle is Germany, its corner at
 * Luxembourg is Luxembourg. Anywhere else (in the sea, on a country without an amount) it is the
 * nearest with an amount that is smaller than a finger: nobody hits Malta, and a finger beside it
 * means it. `scale` is how many px a unit is, and `counted` the countries with an amount.
 */
export function countryUnder(
  at: readonly [x: number, y: number],
  on: string | null,
  scale: number,
  counted: readonly string[],
): string | null {
  const smaller = (place: Place, px: number) => place.marked || sizeOf(place.box) * scale < px;
  const place = on === null ? undefined : PLACES.get(on);
  const hit = place !== undefined && !smaller(place, REACH_OVER) && counted.includes(place.code);
  const reach = hit ? REACH_OVER : REACH;
  let nearest: string | null = null;
  let least = reach;
  for (const code of counted) {
    const other = PLACES.get(code);
    if (!other || !smaller(other, reach)) continue;
    const away = Math.hypot(other.at[0] - at[0], other.at[1] - at[1]) * scale;
    if (away > least) continue;
    least = away;
    nearest = code;
  }
  return nearest ?? on;
}

// --- the names ----------------------------------------------------------------------------------

/** ISO 3166's code for a place that is not known, which `Intl` has words for. */
const UNKNOWN = "ZZ";

const writers = new Map<string, Intl.DisplayNames>();

/**
 * A country's everyday name in a language: „USA“, „Hongkong“ (`style: "short"`), not
 * „Sonderverwaltungsregion Hongkong“. A code nobody has given a country is written as it stands,
 * and an empty one, or one that is no code at all, says that the region is not known.
 */
export function countryName(code: string, locale: string): string {
  let names = writers.get(locale);
  if (!names) {
    names = new Intl.DisplayNames(locale, { type: "region", style: "short" });
    writers.set(locale, names);
  }
  // `of` throws at anything but two letters or three digits.
  return names.of(/^[A-Z]{2}$/.test(code) ? code : UNKNOWN) ?? code;
}
