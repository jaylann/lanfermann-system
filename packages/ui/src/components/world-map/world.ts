import { type HeatStep, heatStepBounds, heatStepOf } from "@/components/heatmap/heat-scale";

import { HEIGHT, outlines, points, rooms, SMALL_AREA, WIDTH } from "./outlines.generated";

/**
 * What the `WorldMap` works out: which countries it can show, which bring something, the part of
 * the world the map opens on and which country a finger meant. No React, so the tests read it
 * directly. It imports the outlines (76 KB, 28 KB gzipped): only the entry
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
  /** The box of its largest part (France without Corsica); a point's has no size. */
  box: Box;
  /** The box of that part with every part near it: Japan with Hokkaidō, the USA without Alaska. */
  whole: Box;
  /** The middle of that box. */
  at: readonly [x: number, y: number];
  /**
   * The side of a square with its area: how large it looks, whatever its shape. Nothing for a
   * point.
   */
  side: number;
  /**
   * Whether a mark may stand for it: it is a point, or covers so little that it is lost where the
   * map is small. How large the mark is, and whether there is one, goes by the map's own size
   * (`world-map.css`).
   */
  small: boolean;
};

const sizeOf = ([left, top, right, bottom]: Box): number => Math.max(right - left, bottom - top);

/**
 * Every country the map knows, by its code. A `Map`, so a code that happens to be the name of
 * something every object has (`constructor`) finds no country.
 */
export const PLACES: ReadonlyMap<string, Place> = new Map(
  [
    ...outlines.map(([code, d, box, area, whole = box]): Place => {
      const [left, top, right, bottom] = box;
      const at = [(left + right) / 2, (top + bottom) / 2] as const;
      return { code, d, box, whole, at, side: Math.sqrt(area), small: area <= SMALL_AREA };
    }),
    ...points.map(([code, x, y]): Place => ({
      code,
      box: [x, y, x, y],
      whole: [x, y, x, y],
      at: [x, y],
      side: 0,
      small: true,
    })),
  ].map((place) => [place.code, place]),
);

const beside = new Map(rooms.map(([code, ...neighbours]) => [code, neighbours]));

/**
 * How wide the mark of a small country may be, in units, so that it covers no neighbour with a
 * larger amount (no more than an eighth of it): `null` where none holds it back. Liechtenstein's
 * would hide Switzerland, which brings more. On a neighbour that brings less it may lie: the marks
 * would else be gone wherever the world is densely settled.
 */
export function roomOf(code: string, valueOf: (code: string) => number): number | null {
  const own = valueOf(code);
  const held = beside.get(code)?.find(([neighbour]) => valueOf(neighbour) > own);
  return held ? held[1] : null;
}

// --- the amounts --------------------------------------------------------------------------------

/** The least a figure by country says of one: its code, and how much or a text in its place. */
type Amount = { code: string; value: number | null; text?: string };

/** A code as the map reads it: „de“ and „ DE“ are Germany as „DE“ is. */
export const codeOf = (code: string): string => code.trim().toUpperCase();

/** A country's figure: nothing where there is none or it is no number. */
export const amountOf = (value: number | null | undefined): number =>
  value != null && Number.isFinite(value) ? value : 0;

export type Tally<Row> = {
  /**
   * Every row by its code. A code given twice is one country: its first row, both amounts, and
   * `several`, since what a row says of its own amount is not true of the sum.
   */
  rows: ReadonlyMap<string, { row: Row; value: number; several?: true }>;
  /** The countries on the map with an amount, the one with the most first. */
  ranked: readonly string[];
  /**
   * The countries on the map that have a text and no amount, by code. One given twice is none: what
   * a row says of its own part is not true of the whole.
   */
  worded: readonly string[];
  /**
   * The codes the map has no place for: those with an amount, the one with the most first, then
   * those with a text alone.
   */
  elsewhere: readonly string[];
};

/**
 * Whether a country says something in words alone: a text and no value, as an amount in a currency
 * nobody has a rate for. Nought is a value: nothing, however it is worded.
 */
export const isWorded = ({ row, several }: { row: Amount; several?: true }): boolean =>
  !several && Boolean(row.text) && (row.value == null || !Number.isFinite(row.value));

export function tallyOf<Row extends Amount>(data: readonly Row[]): Tally<Row> {
  const rows = new Map<string, { row: Row; value: number; several?: true }>();
  for (const row of data) {
    const code = codeOf(row.code);
    const found = rows.get(code);
    const value = amountOf(row.value) + (found?.value ?? 0);
    rows.set(code, found ? { row: found.row, value, several: true } : { row, value });
  }
  // Equal amounts by code and not by name: a name can sort differently on the server and in the
  // browser, which would then hydrate into another order.
  const counted = [...rows]
    .filter(([, { value }]) => value !== 0)
    .sort(([a, one], [b, other]) => other.value - one.value || (a < b ? -1 : 1))
    .map(([code]) => code);
  const worded = [...rows]
    .filter(([, found]) => isWorded(found))
    .map(([code]) => code)
    .sort();
  return {
    rows,
    ranked: counted.filter((code) => PLACES.has(code)),
    worded: worded.filter((code) => PLACES.has(code)),
    elsewhere: [...counted, ...worded].filter((code) => !PLACES.has(code)),
  };
}

/** Whether a country is a link; an empty address is none. */
export const leads = (row: { href?: string; render?: unknown }): boolean =>
  Boolean(row.href) || row.render !== undefined;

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
/**
 * The least a frame shows, about from Ireland to the Black Sea: a country keeps its neighbours, and
 * the outlines, drawn for a map of the whole world, still look like coasts and not like corners.
 */
const FRAME_LEAST = 140;
/** The most: a frame wider than this part of the world would hardly enlarge it. */
const FRAME_MOST = 0.6;
/** What fades at a cut side, as a share of the frame's width (`--fade`, `world-map.css`). */
const FRAME_FADE = 0.06;
/** The room around the framed countries on each side, as such a share: the fade and a little more. */
const FRAME_ROOM = 0.07;
/** What stands around a point, so that a frame of one alone has a box to go by. */
const POINT_ROOM = 6;

const within = (value: number, least: number, most: number): number =>
  Math.min(Math.max(value, least), most);

/**
 * The part of the world the map shows first: the countries that together bring most of the amount,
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
    left = Math.min(left, place.whole[0] - room);
    top = Math.min(top, place.whole[1] - room);
    right = Math.max(right, place.whole[2] + room);
    bottom = Math.max(bottom, place.whole[3] + room);
    counted += value;
    if (counted >= enough) break;
  }
  const width = Math.max(
    (right - left) / (1 - 2 * FRAME_ROOM),
    (bottom - top) / (HEIGHT / WIDTH - 2 * FRAME_ROOM),
    FRAME_LEAST,
  );
  if (width > WIDTH * FRAME_MOST) return null;
  const height = (width * HEIGHT) / WIDTH;
  const x = within((left + right - width) / 2, 0, WIDTH - width);
  const y = within((top + bottom - height) / 2, 0, HEIGHT - height);
  return [x, y, x + width, y + height];
}

/**
 * Whether a country stands whole in a frame, clear of what fades at the sides that are cut. (A side
 * at the edge of the world is not.)
 */
export function standsIn({ whole }: Place, [left, top, right, bottom]: Box): boolean {
  const fade = (right - left) * FRAME_FADE;
  return (
    (left <= 0 || whole[0] >= left + fade) &&
    (top <= 0 || whole[1] >= top + fade) &&
    (right >= WIDTH || whole[2] <= right - fade) &&
    (bottom >= HEIGHT || whole[3] <= bottom - fade)
  );
}

/** How much a frame enlarges the world. */
export const zoomOf = (frame: Box): number => WIDTH / (frame[2] - frame[0]);

/**
 * The CSS `transform` that fills the map's box with `frame`. The way comes first, already in the
 * size of the frame: a transition moves both parts by the same share at a time, so every country
 * goes straight from its place in one frame to its place in the other. With the scale first the way
 * would be enlarged by a zoom that is itself changing, and Germany would leave the map and return.
 */
export function transformOf(frame: Box): string {
  const [left, top] = frame;
  const zoom = zoomOf(frame);
  return `translate(${round(-left * zoom)}px, ${round(-top * zoom)}px) scale(${round(zoom)})`;
}

const round = (value: number) => Math.round(value * 1000) / 1000;

/** How the map stands, for CSS: how close, which sides are cut (1) or end (0), and where it lies. */
export type View = {
  zoom: number | string;
  cut: Readonly<Record<"left" | "top" | "right" | "bottom", number | string>>;
  transform: string;
};

/**
 * The view of a frame; the whole world for `null`. `byWidth` is one that shows the frame or the
 * whole world by the map's own width: every number then follows `--map-whole` (`whole-from.ts`), so
 * the page a server sends stands right at any width, before a script has run.
 */
export function viewOf(frame: Box | null, byWidth = false): View {
  const box = frame ?? ([0, 0, WIDTH, HEIGHT] as const);
  const [left, top, right, bottom] = box;
  const of = (framed: number, world: number) =>
    byWidth ? `calc(${world} + ${round(framed - world)} * (1 - var(--map-whole)))` : framed;
  const zoom = zoomOf(box);
  const away = (value: number) => `calc(${round(value)}px * (1 - var(--map-whole)))`;
  return {
    zoom: of(zoom, 1),
    cut: {
      left: of(left > 0 ? 1 : 0, 0),
      top: of(top > 0 ? 1 : 0, 0),
      right: of(right < WIDTH ? 1 : 0, 0),
      bottom: of(bottom < HEIGHT ? 1 : 0, 0),
    },
    // Both forms are a way and then a scale, so a press moves straight from one to the other.
    transform: byWidth
      ? `translate(${away(-left * zoom)}, ${away(-top * zoom)}) scale(${of(zoom, 1)})`
      : transformOf(box),
  };
}

// --- the pointer --------------------------------------------------------------------------------

/** How far a place lies from a country's middle, in units. */
const away = (place: Place, [x, y]: readonly [number, number]): number =>
  Math.hypot(place.at[0] - x, place.at[1] - y);

/**
 * The country drawn at a point: of the `marks` that lie there, which cover one another where
 * islands are close, the one whose middle is nearest; without a mark, the country whose `outline`
 * lies there.
 */
export function countryAt(
  at: readonly [x: number, y: number],
  marks: readonly string[],
  outline: string | null,
): string | null {
  let nearest = outline;
  let least = Infinity;
  for (const code of marks) {
    const place = PLACES.get(code);
    if (!place || away(place, at) >= least) continue;
    least = away(place, at);
    nearest = code;
  }
  return nearest;
}

/** The widest a mark is with the gap around it, in px (`--map-mark`, `world-map.css`). */
const MARK = 10.4;

/**
 * Whether a country is drawn no larger than a mark, `scale` px to a unit. One that lies on it may
 * then cover all of it, so where both are they share the place (`countryAt`): Liechtenstein's lies
 * on Switzerland, and on a map of the whole world nothing else was left of Switzerland to point at.
 */
export const underAMark = ({ box }: Place, scale: number): boolean => sizeOf(box) * scale < MARK;

/** How far from a small country a finger may land and still mean it, in px: a target of 44px. */
const REACH = 22;
/** The same where it lands on another country, one large enough to be meant itself. */
const REACH_ON_LAND = 8;
/** From what size a finger on a country can mean it, in px: a mark is as large on a phone. */
const TO_HIT = 6;

/** How large the part of a country is that holds a point, in units: nothing where none does. */
function partAt({ d = "" }: Place, [x, y]: readonly [number, number]): number {
  for (const ring of d.split("z")) {
    const box: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
    const corners: (readonly [number, number])[] = [];
    let [cornerX, cornerY] = [0, 0];
    // The first corner is where it lies, each after it the way from the one before.
    for (const [, right, down] of ring.matchAll(/(-?\d*\.?\d+) ?(-?\d*\.?\d+)/g)) {
      cornerX += Number(right);
      cornerY += Number(down);
      corners.push([cornerX, cornerY]);
      box[0] = Math.min(box[0], cornerX);
      box[1] = Math.min(box[1], cornerY);
      box[2] = Math.max(box[2], cornerX);
      box[3] = Math.max(box[3], cornerY);
    }
    if (x < box[0] || y < box[1] || x > box[2] || y > box[3]) continue;
    let holds = false;
    let [fromX, fromY] = corners.at(-1) ?? [0, 0];
    for (const [toX, toY] of corners) {
      if (toY > y !== fromY > y && x < ((fromX - toX) * (y - toY)) / (fromY - toY) + toX) {
        holds = !holds;
      }
      [fromX, fromY] = [toX, toY];
    }
    if (holds) return sizeOf(box);
  }
  return 0;
}

/**
 * The country a finger meant where `drawn` is drawn under it (`countryAt`). A country with an
 * amount is what it says it is. In the sea it is the nearest with an amount that is smaller than a
 * finger: nobody hits Malta, and a finger beside it means it. So it is on a country without an
 * amount that is itself too small to hit. On one that is not (France, 26px wide on a phone), the
 * finger means that country, unless it is right beside a small one that has a mark (Luxembourg), and
 * no farther from its middle than a quarter of the land it is on. `scale` is how many px a unit is,
 * and `counted` the countries that say something.
 */
export function countryNear(
  at: readonly [x: number, y: number],
  drawn: string | null,
  scale: number,
  counted: readonly string[],
): string | null {
  if (drawn !== null && counted.includes(drawn)) return drawn;
  const on = drawn === null ? undefined : PLACES.get(drawn);
  const land = on ? partAt(on, at) * scale : 0;
  const onLand = land >= TO_HIT;
  let nearest = drawn;
  let least = onLand ? Math.min(REACH_ON_LAND, land / 4) : REACH;
  for (const code of counted) {
    const place = PLACES.get(code);
    if (!place) continue;
    const size = sizeOf(place.box) * scale;
    if (onLand ? !place.small || size >= REACH_ON_LAND : !place.small && size >= REACH) continue;
    if (away(place, at) * scale > least) continue;
    least = away(place, at) * scale;
    nearest = code;
  }
  return nearest;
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
