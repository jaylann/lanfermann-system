import { equalEarth } from "./equal-earth.ts";

/**
 * Draws the outlines of the `WorldMap` from Natural Earth's countries: one SVG path per country in
 * a box 1000 units wide, and a point for each country too small to have an outline at this scale.
 * Pure, so the tests can draw a made-up world; `generate-world-map.ts` hands it the real files.
 *
 * - **Projection:** Equal Earth, which keeps areas true, so a country does not look larger for lying
 *   far north. Cut between 84° N and 60° S, so without Antarctica.
 * - **Keys:** ISO 3166-1 alpha-2 codes, and `XK` for Kosovo, which most sources use though ISO has
 *   not assigned it.
 * - **Size:** coordinates in tenths of a unit, relative after the first of each ring.
 * - **Small countries:** the ones the map may have to mark, each with its larger neighbours and how
 *   wide a mark on it may be before it covers too much of each (`rooms`).
 *
 * **Which country a place is drawn under.** Figures come with ISO 3166 codes, so a place has to be
 * drawn under the code a figure from there carries, or the map would shade one country and name
 * another. Natural Earth's countries show who holds a place instead. Where the two part, the
 * tables below move the place to its ISO code (`JOINED`, `MOVED`, `SPLIT`), and what then belongs
 * together is joined into one outline. It says which code a figure counts under and nothing about
 * who is right.
 */

/** The size of the map's box, and where the world is cut. */
export const WIDTH = 1000;
const NORTH = 84;
const SOUTH = -60;

/**
 * Areas without an ISO code of their own, by Natural Earth's `ADM0_A3`, and the code their figures
 * carry: Northern Cyprus counts under Cyprus, Somaliland under Somalia.
 */
const JOINED: ReadonlyMap<string, string> = new Map([
  ["CYN", "CY"],
  ["SOL", "SO"],
]);

/**
 * Parts of one country that ISO 3166 lists under a code of their own or another's: its polygons
 * (as many as `parts` says) whose every point lies `within` west, south, east and north. French
 * Guiana and Svalbard have their own codes, and Crimea is `UA-43` in ISO 3166-2.
 */
const MOVED: readonly {
  from: string;
  to: string;
  parts: number;
  within: readonly [west: number, south: number, east: number, north: number];
}[] = [
  { from: "FR", to: "GF", parts: 1, within: [-55, 2, -51, 6] },
  { from: "NO", to: "SJ", parts: 3, within: [10, 76, 28, 81] },
  { from: "RU", to: "UA", parts: 1, within: [32, 44, 37, 46.3] },
];

/**
 * A stretch of one country's outline that has a code of its own: from the corner at `start` to the
 * one at `end` in the ring's own order, closed by the straight line between them. Western Sahara
 * (`EH`) begins south of 27°40' N, and the source draws most of it as a part of Morocco.
 */
const SPLIT: readonly { from: string; to: string; start: Position; end: Position }[] = [
  { from: "MA", to: "EH", start: [-8.666, 27.656], end: [-13.122, 27.654] },
];

/** Without an outline, as they lie below the cut; a point on the lower edge stands for them. */
const BELOW: ReadonlySet<string> = new Set(["AQ"]);

/**
 * Codes the detailed file has no feature for, as they are parts of another country there: where
 * their main island or town lies.
 */
const EXTRA_POINTS: ReadonlyMap<string, Position> = new Map([
  ["BQ", [-68.26, 12.18]], // Bonaire
  ["BV", [3.36, -54.42]], // Bouvet Island
  ["CC", [96.87, -12.16]], // Cocos (Keeling) Islands
  ["CX", [105.62, -10.49]], // Christmas Island
  ["GP", [-61.55, 16.25]], // Guadeloupe
  ["MQ", [-61.02, 14.64]], // Martinique
  ["RE", [55.53, -21.12]], // Réunion
  ["TK", [-171.85, -9.2]], // Tokelau
  ["YT", [45.14, -12.83]], // Mayotte
]);

/** Longitude and latitude, in degrees. */
export type Position = readonly [lon: number, lat: number];
/** A closed ring: its last position is its first. */
type Ring = readonly Position[];
/** An outer ring, then its holes (Lesotho in South Africa). */
type Polygon = readonly Ring[];
/** A place on the map in tenths of a unit: whole numbers, so relative steps add up exactly. */
type Tenths = readonly [x: number, y: number];

/** What is read of one of Natural Earth's countries. */
type Feature = {
  name: string;
  /** Its ISO code, `null` where the source knows none. */
  code: string | null;
  /** Where its name would stand. */
  label: Position;
  polygons: readonly Polygon[];
};

export type WorldOutline = {
  code: string;
  /** The path of all its parts. */
  d: string;
  /** The box of its largest part (France without Corsica): left, top, right, bottom. */
  box: Box;
  /** The box of that part and every part near it (`NEAR`): what a frame around it has to show. */
  whole: Box;
  /** The area all its parts cover, in square units. */
  area: number;
};

type Box = readonly [left: number, top: number, right: number, bottom: number];

/** A small country, and for each neighbour how wide a mark on it may be for that one's sake. */
export type Room = { code: string; beside: readonly (readonly [code: string, widest: number])[] };

export type World = {
  height: number;
  outlines: WorldOutline[];
  /** The countries too small for an outline, each where it lies. */
  points: { code: string; at: readonly [number, number] }[];
  rooms: Room[];
};

// --- the map ------------------------------------------------------------------------------------

const [EAST] = equalEarth(180, 0);
const SCALE = WIDTH / (2 * EAST);
const [, TOP] = equalEarth(0, NORTH);
const [, BOTTOM] = equalEarth(0, SOUTH);

/** The height of the map's box, from its width, the projection and the cut. */
export const HEIGHT = Math.round((TOP - BOTTOM) * SCALE);

function tenths([lon, lat]: Position): Tenths {
  const [x, y] = equalEarth(lon, lat);
  return [Math.round((x + EAST) * SCALE * 10), Math.round((TOP - y) * SCALE * 10)];
}

/** Where a place lies on the map, in units of its box, as the outlines are drawn. */
export function pointOnMap(place: Position): readonly [number, number] {
  const [x, y] = tenths(place);
  return [x / 10, y / 10];
}

// --- reading the source -------------------------------------------------------------------------

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function objectAt(parent: Json, key: string): Json {
  const value = parent[key];
  if (!isObject(value)) throw new Error(`"${key}" is no object: the source has changed.`);
  return value;
}

function listOf(value: unknown, what: string): readonly unknown[] {
  if (!Array.isArray(value)) throw new Error(`Expected a list of ${what}: the source has changed.`);
  return value;
}

function textAt(parent: Json, key: string): string {
  const value = parent[key];
  if (typeof value !== "string") throw new Error(`"${key}" is no text: the source has changed.`);
  return value;
}

function positionOf(value: unknown): Position {
  const [lon, lat] = listOf(value, "coordinates");
  if (typeof lon !== "number" || typeof lat !== "number") {
    throw new Error("A position is no pair of numbers: the source has changed.");
  }
  return [lon, lat];
}

const ringOf = (value: unknown): Ring => listOf(value, "positions").map(positionOf);
const polygonOf = (value: unknown): Polygon => listOf(value, "rings").map(ringOf);

/** The countries of one of Natural Earth's GeoJSON files. */
function featuresOf(source: unknown): Feature[] {
  if (!isObject(source)) throw new Error("The source is no GeoJSON object.");
  return listOf(source.features, "features").map((entry) => {
    if (!isObject(entry)) throw new Error("A feature is no object: the source has changed.");
    const properties = objectAt(entry, "properties");
    const geometry = objectAt(entry, "geometry");
    const type = textAt(geometry, "type");
    if (type !== "Polygon" && type !== "MultiPolygon") {
      throw new Error("A country is drawn as neither a polygon nor several.");
    }
    const code = JOINED.get(textAt(properties, "ADM0_A3")) ?? textAt(properties, "ISO_A2_EH");
    return {
      name: textAt(properties, "NAME"),
      code: /^[A-Z]{2}$/.test(code) ? code : null,
      label: positionOf([properties.LABEL_X, properties.LABEL_Y]),
      polygons:
        type === "Polygon"
          ? [polygonOf(geometry.coordinates)]
          : listOf(geometry.coordinates, "polygons").map(polygonOf),
    };
  });
}

// --- joining what belongs together --------------------------------------------------------------

const keyOf = ([lon, lat]: Position): string => `${lon},${lat}`;

/** Each position of a list with the one after it. */
function pairs<Item>(list: readonly Item[]): (readonly [Item, Item])[] {
  const found: (readonly [Item, Item])[] = [];
  let before: Item | undefined;
  for (const item of list) {
    if (before !== undefined) found.push([before, item]);
    before = item;
  }
  return found;
}

/** Twice the signed area a closed line encloses: above zero where it runs counterclockwise. */
const signedArea = (closed: readonly (readonly [number, number])[]): number =>
  pairs(closed).reduce((sum, [[x, y], [nextX, nextY]]) => sum + x * nextY - nextX * y, 0);

const counterclockwise = (ring: Ring): Ring => (signedArea(ring) < 0 ? ring.toReversed() : ring);

/** The edges of a ring, run counterclockwise, each named by its two ends. */
const edgesOf = (ring: Ring): (readonly [Position, Position])[] => pairs(counterclockwise(ring));
const edgeKey = (from: Position, to: Position): string => `${keyOf(from)} ${keyOf(to)}`;

/** Whether two outer rings share a stretch of border: an edge that the other runs backwards. */
function touching(a: Ring, b: Ring): boolean {
  const backwards = new Set(edgesOf(b).map(([from, to]) => edgeKey(to, from)));
  return edgesOf(a).some(([from, to]) => backwards.has(edgeKey(from, to)));
}

/**
 * Two outer rings that share a border, as one. An edge that the other ring runs backwards is that
 * border and is dropped; what is left is walked into one ring. The corners of neighbours are the
 * same numbers in the source, so they meet.
 */
export function union(a: Ring, b: Ring): Ring {
  const edges = [...edgesOf(a), ...edgesOf(b)];
  const all = new Set(edges.map(([from, to]) => edgeKey(from, to)));
  const next = new Map<string, Position>();
  let start: Position | undefined;
  for (const [from, to] of edges) {
    if (all.has(edgeKey(to, from))) continue;
    if (next.has(keyOf(from))) throw new Error(`Two outlines meet twice at ${keyOf(from)}.`);
    next.set(keyOf(from), to);
    start ??= from;
  }
  if (!start) throw new Error("Two outlines are the same one.");
  const ring: Position[] = [start];
  let at = next.get(keyOf(start));
  while (at && keyOf(at) !== keyOf(start) && ring.length <= next.size) {
    ring.push(at);
    at = next.get(keyOf(at));
  }
  if (!at || ring.length !== next.size) throw new Error("Two outlines do not join into one.");
  return [...ring, start];
}

/** A country's polygons, with those that share a border joined, so no line runs through it. */
function joined(polygons: readonly Polygon[]): Polygon[] {
  const done: Polygon[] = [];
  const open = [...polygons];
  for (let polygon = open.shift(); polygon; polygon = open.shift()) {
    const [outer, ...holes] = polygon;
    if (!outer) continue;
    const at = open.findIndex(([other]) => other !== undefined && touching(outer, other));
    const [other, ...otherHoles] = open[at] ?? [];
    if (!other) {
      done.push(polygon);
      continue;
    }
    // Back into the queue: what it has become may touch a third.
    open.splice(at, 1);
    open.unshift([union(outer, other), ...holes, ...otherHoles]);
  }
  return done;
}

/** The place in a ring of its corner at `corner`, within a thousandth of a degree, or -1. */
const cornerAt = (ring: Ring, [lon, lat]: Position): number =>
  ring.findIndex(([x, y]) => Math.abs(x - lon) < 1e-3 && Math.abs(y - lat) < 1e-3);

/** Every code's polygons, with `MOVED` and `SPLIT` applied. */
function byCode(features: readonly Feature[]): Map<string, Polygon[]> {
  const found = new Map<string, Polygon[]>();
  const of = (code: string) => found.get(code) ?? [];
  for (const { name, code, polygons } of features) {
    if (code === null) throw new Error(`${name} has no ISO code: say which one it counts under.`);
    if (!BELOW.has(code)) found.set(code, [...of(code), ...polygons]);
  }

  for (const { from, to, parts, within } of MOVED) {
    const [west, south, east, north] = within;
    const inside = ([outer = []]: Polygon) =>
      outer.every(([lon, lat]) => lon >= west && lon <= east && lat >= south && lat <= north);
    const moved = of(from).filter(inside);
    if (moved.length !== parts) {
      throw new Error(`${from} has ${moved.length} parts to move to ${to}, not ${parts}.`);
    }
    found.set(
      from,
      of(from).filter((polygon) => !inside(polygon)),
    );
    found.set(to, [...of(to), ...moved]);
  }

  for (const { from, to, start, end } of SPLIT) {
    let cut: Ring | undefined;
    const kept = of(from).map((polygon): Polygon => {
      const [outer = [], ...holes] = polygon;
      const first = cornerAt(outer, start);
      const last = cornerAt(outer, end);
      if (first < 0 || last <= first) return polygon;
      const part = outer.slice(first, last + 1);
      cut = [...part, ...part.slice(0, 1)];
      return [[...outer.slice(0, first + 1), ...outer.slice(last)], ...holes];
    });
    if (!cut) throw new Error(`No outline of ${from} has the two corners where ${to} begins.`);
    found.set(from, kept);
    found.set(to, [...of(to), [cut]]);
  }
  return new Map([...found].map(([code, polygons]) => [code, joined(polygons)]));
}

// --- drawing ------------------------------------------------------------------------------------

/** Tenths as SVG reads them, at their shortest: 123 as "12.3", -5 as "-.5", 50 as "5". */
function written(value: number): string {
  const size = Math.abs(value);
  const whole = Math.floor(size / 10);
  const rest = size % 10;
  const digits = rest === 0 ? `${whole}` : `${whole === 0 ? "" : whole}.${rest}`;
  return value < 0 ? `-${digits}` : digits;
}

/** Numbers one after another: a minus, or a dot after a number that has one, parts them already. */
function numbers(values: readonly number[]): string {
  let text = "";
  for (const value of values.map(written)) {
    const parted =
      text === "" || value.startsWith("-") || (value.startsWith(".") && /\.\d*$/.test(text));
    text += parted ? value : ` ${value}`;
  }
  return text;
}

/** A ring on the map, without the repeats that rounding makes and without its closing corner. */
function cornersOf(ring: Ring, name: string): Tenths[] {
  for (const [[lon], [nextLon]] of pairs(ring)) {
    if (Math.abs(nextLon - lon) > 180) throw new Error(`${name} runs across the map's edge.`);
  }
  const corners: Tenths[] = [];
  for (const position of ring) {
    const [, lat] = position;
    if (lat > NORTH || lat < SOUTH) throw new Error(`${name} reaches past the cut, to ${lat}°.`);
    const corner = tenths(position);
    const last = corners.at(-1);
    if (last?.[0] !== corner[0] || last[1] !== corner[1]) corners.push(corner);
  }
  const first = corners[0];
  const last = corners.at(-1);
  if (corners.length > 1 && first?.[0] === last?.[0] && first?.[1] === last?.[1]) corners.pop();
  return corners;
}

/** Closed lines, in units. */
type Rings = (readonly (readonly [number, number])[])[];
/** An outline with its corners in units, by ring, which the rooms are measured from. */
type Drawn = WorldOutline & { rings: Rings };

/** The box of a line of corners given in units, in whole ones. */
function boxOf(corners: readonly (readonly [number, number])[]): Box {
  const xs = corners.map(([x]) => x);
  const ys = corners.map(([, y]) => y);
  return [
    Math.floor(Math.min(...xs)),
    Math.floor(Math.min(...ys)),
    Math.ceil(Math.max(...xs)),
    Math.ceil(Math.max(...ys)),
  ];
}

/**
 * How far apart two parts of a country may lie and still be seen as one, in units (about 550 km).
 * From the largest part on, each one near to any already taken belongs to it: Japan with Hokkaidō,
 * Indonesia from Sumatra to Papua, both halves of Malaysia (15 units apart), but not Alaska (17)
 * and not Hawaii.
 */
const NEAR = 16;

/** The largest of a country's parts, given first, with all that lie near it. */
function nearest([largest, ...others]: Rings): Rings {
  if (!largest) return [];
  const taken: Rings = [largest];
  let open = others;
  for (;;) {
    const near = open.filter((part) => taken.some((each) => apart(part, each) <= NEAR));
    if (near.length === 0) return taken;
    taken.push(...near);
    open = open.filter((part) => !near.includes(part));
  }
}

function outlineOf(code: string, polygons: readonly Polygon[]): Drawn {
  let d = "";
  let area = 0;
  const rings: Rings = [];
  const parts: { size: number; ring: Rings[number] }[] = [];
  for (const polygon of polygons) {
    for (const [index, ring] of polygon.entries()) {
      const corners = cornersOf(ring, code);
      const [first] = corners;
      // Rounding folds a very small island into fewer than three corners: nothing to draw.
      if (!first || corners.length < 3) continue;
      const steps = pairs(corners).flatMap(([[x, y], [nextX, nextY]]) => [nextX - x, nextY - y]);
      d += `M${numbers(first)}l${numbers(steps)}z`;
      const closed = [...corners, first];
      const size = Math.abs(signedArea(closed));
      // Twice the area, in tenths by tenths; a hole takes its share away again.
      area += ((index === 0 ? 1 : -1) * size) / 200;
      const drawn = closed.map(([x, y]) => [x / 10, y / 10] as const);
      rings.push(drawn);
      if (index === 0) parts.push({ size, ring: drawn });
    }
  }
  if (d === "") throw new Error(`${code} is too small for an outline at this scale.`);
  const bySize = parts.sort((a, b) => b.size - a.size).map(({ ring }) => ring);
  return {
    code,
    d,
    box: boxOf(bySize.slice(0, 1).flat()),
    whole: boxOf(nearest(bySize).flat()),
    area: Math.max(0.1, Math.round(area * 10) / 10),
    rings,
  };
}

// --- the room for a mark ------------------------------------------------------------------------

/**
 * The most area, in square units, that an outline may cover to count as small: about 21 000 km²
 * (Israel, El Salvador, Montenegro). By area and not by length, so Jamaica is small too. What has
 * no outline is small as well.
 */
export const SMALL_AREA = 18;
/** The share of a neighbour that a mark may cover at the most. */
const COVERED = 1 / 8;
/** Wider than this no mark is, in units: 8px on a map 310px wide. */
const WIDEST = 26;

/** How far a point lies from an outline's nearest border; nothing where it lies inside. */
function distanceTo([x, y]: readonly [number, number], rings: Rings): number {
  let inside = false;
  let least = Infinity;
  for (const ring of rings) {
    for (const [[ax, ay], [bx, by]] of pairs(ring)) {
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
      const long = (bx - ax) ** 2 + (by - ay) ** 2;
      const along = long === 0 ? 0 : ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / long;
      const at = Math.min(Math.max(along, 0), 1);
      least = Math.min(least, Math.hypot(ax + at * (bx - ax) - x, ay + at * (by - ay) - y));
    }
  }
  return inside ? 0 : least;
}

/** How far two parts lie from each other: from a corner of one to the other's nearest border. */
const apart = (a: Rings[number], b: Rings[number]): number =>
  Math.min(...a.map((at) => distanceTo(at, [b])), ...b.map((at) => distanceTo(at, [a])));

/**
 * How wide a round mark at a small country may be, in units, before it covers more than an eighth
 * of each neighbour: as wide as it stays clear of the border, or as an eighth of the neighbour's
 * area allows, whichever is more. Which neighbours count is up to the figures (the ones with a
 * larger amount), so each is written down, except those that never hold a mark back.
 */
function roomsOf(outlines: readonly Drawn[], points: World["points"]): Room[] {
  const small = [
    ...outlines
      .filter(({ area }) => area <= SMALL_AREA)
      .map(({ code, box: [left, top, right, bottom] }) => ({
        code,
        at: [(left + right) / 2, (top + bottom) / 2] as const,
      })),
    ...points,
  ];
  return small
    .map(({ code, at }) => ({
      code,
      beside: outlines
        .filter((outline) => outline.code !== code)
        .map(({ code: beside, area, rings }) => {
          const clear = 2 * distanceTo(at, rings);
          const covered = 2 * Math.sqrt((COVERED * area) / Math.PI);
          const widest = Math.max(clear, covered);
          // To a tenth where it matters, and whole beyond.
          return [beside, widest < 10 ? Math.floor(widest * 10) / 10 : Math.floor(widest)] as const;
        })
        .filter(([, widest]) => widest < WIDEST)
        .sort(([, a], [, b]) => a - b),
    }))
    .filter(({ beside }) => beside.length > 0)
    .sort((a, b) => byKey([a.code, a], [b.code, b]));
}

/** By code unit, so the file is the same whatever language the machine sorts in. */
const byKey = <Value>([a]: readonly [string, Value], [b]: readonly [string, Value]): number =>
  a < b ? -1 : a > b ? 1 : 0;

/**
 * The world from two of Natural Earth's files, parsed: the outlines from `coarse` (1:110m), and
 * from `detailed` (1:10m) only where the countries lie that the coarse one leaves out.
 */
export function drawWorld(coarse: unknown, detailed: unknown): World {
  const outlines = [...byCode(featuresOf(coarse))]
    .sort(byKey)
    .map(([code, polygons]) => outlineOf(code, polygons));
  const outlined = new Set(outlines.map(({ code }) => code));
  const places = new Map(EXTRA_POINTS);
  for (const { code, label } of featuresOf(detailed)) if (code !== null) places.set(code, label);
  const points = [...places]
    .filter(([code]) => !outlined.has(code))
    .sort(byKey)
    .map(([code, [lon, lat]]) => ({ code, at: pointOnMap([lon, Math.max(lat, SOUTH + 1)]) }));
  return {
    height: HEIGHT,
    outlines: outlines.map(({ code, d, box, whole, area }) => ({ code, d, box, whole, area })),
    points,
    rooms: roomsOf(outlines, points),
  };
}

/** The file the `WorldMap` reads: the world as plain lists, a line per country. */
export function renderWorldMap({ height, outlines, points, rooms }: World, source: string): string {
  return [
    "// Generated by `bun run gen:world-map`; do not edit.",
    `// Made with Natural Earth (naturalearthdata.com), which is in the public domain: ${source}.`,
    "// Projected to Equal Earth, places drawn under their ISO 3166 code (scripts/render-world-map.ts).",
    "",
    "/** The size of the map's box: the world from 84° N to 60° S. */",
    `export const WIDTH = ${WIDTH};`,
    `export const HEIGHT = ${height};`,
    "",
    "/**",
    " * A country's code, its path, the box of its largest part (left, top, right, bottom), the area of",
    " * all its parts, in square units, and the box of the largest with every part near it, where that",
    " * is another one.",
    " */",
    "export type OutlineEntry = readonly [",
    "  code: string,",
    "  d: string,",
    "  box: readonly [left: number, top: number, right: number, bottom: number],",
    "  area: number,",
    "  whole?: readonly [left: number, top: number, right: number, bottom: number],",
    "];",
    "/** The code of a country too small for an outline, and where it lies. */",
    "export type PointEntry = readonly [code: string, x: number, y: number];",
    "/**",
    " * A small country's code, and its neighbours, each with how wide a mark on the small one may be, in",
    " * units, before it covers too much of that neighbour.",
    " */",
    "export type RoomEntry = readonly [code: string, ...beside: (readonly [string, number])[]];",
    "",
    "export const outlines: readonly OutlineEntry[] = [",
    ...outlines.map(({ code, d, box, whole, area }) => {
      const more = whole.some((side, index) => side !== box[index]) ? [whole] : [];
      return `  ${JSON.stringify([code, d, box, area, ...more])},`;
    }),
    "];",
    "",
    "export const points: readonly PointEntry[] = [",
    ...points.map(({ code, at }) => `  ${JSON.stringify([code, ...at])},`),
    "];",
    "",
    `/** The most area an outline covers whose country is small. */`,
    `export const SMALL_AREA = ${SMALL_AREA};`,
    "",
    "export const rooms: readonly RoomEntry[] = [",
    ...rooms.map(({ code, beside }) => `  ${JSON.stringify([code, ...beside])},`),
    "];",
    "",
  ].join("\n");
}
