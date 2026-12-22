import { describe, expect, it } from "vitest";

import { HEIGHT, outlines, points, WIDTH } from "../src/components/world-map/outlines.generated.ts";
import { equalEarth } from "./equal-earth.ts";
import {
  drawWorld,
  HEIGHT as DRAWN_HEIGHT,
  pointOnMap,
  type Position,
  renderWorldMap,
  union,
  WIDTH as DRAWN_WIDTH,
} from "./render-world-map.ts";

type Corner = readonly [number, number];

/** A path's rings as points: `M x y l dx dy … z`, its numbers written as short as SVG allows. */
function rings(d: string): Corner[][] {
  const numbers = (text = "") => (text.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
  return d
    .split("M")
    .filter(Boolean)
    .map((ring) => {
      const [head, tail] = ring.replace("z", "").split("l");
      const [x = 0, y = 0] = numbers(head);
      let at: Corner = [x, y];
      const corners = [at];
      const steps = numbers(tail);
      for (let index = 0; index + 1 < steps.length; index += 2) {
        at = [at[0] + (steps[index] ?? 0), at[1] + (steps[index + 1] ?? 0)];
        corners.push(at);
      }
      return corners;
    });
}

/** Whether a point lies in a ring: a line from it to the side crosses the ring an odd number of times. */
function lies([x, y]: Corner, ring: readonly Corner[]): boolean {
  let inside = false;
  ring.forEach(([ax, ay], index) => {
    const [bx, by] = ring.at(index - 1) ?? [ax, ay];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  });
  return inside;
}

/** The countries whose outline holds a place on the committed map. */
const countriesAt = (place: Position): string[] =>
  outlines
    .filter(([, d]) => rings(d).filter((ring) => lies(pointOnMap(place), ring)).length % 2 === 1)
    .map(([code]) => code);

const ringsOf = (code: string): number =>
  rings(outlines.find(([found]) => found === code)?.[1] ?? "").length;

describe("the committed outlines", () => {
  it("stand in the box this projection and cut give", () => {
    expect([WIDTH, HEIGHT]).toEqual([DRAWN_WIDTH, DRAWN_HEIGHT]);
  });

  it("draw a place under the code ISO 3166 gives it", () => {
    expect(countriesAt([34.1, 44.95])).toEqual(["UA"]); // Simferopol
    expect(countriesAt([-53, 4])).toEqual(["GF"]); // French Guiana
    expect(countriesAt([16, 78.6])).toEqual(["SJ"]); // Svalbard
    expect(countriesAt([-15.93, 23.7])).toEqual(["EH"]); // Dakhla
    expect(countriesAt([-13.2, 27.15])).toEqual(["EH"]); // Laayoune
    expect(countriesAt([33.4, 35.3])).toEqual(["CY"]); // Kyrenia
    expect(countriesAt([44.06, 9.56])).toEqual(["SO"]); // Hargeisa
    expect(countriesAt([-6.85, 34])).toEqual(["MA"]); // Rabat
    expect(countriesAt([2.35, 48.85])).toEqual(["FR"]); // Paris
    expect(countriesAt([37.6, 55.75])).toEqual(["RU"]); // Moscow
    expect(countriesAt([28, -29.5])).toEqual(["LS"]); // Lesotho, a hole in South Africa
    expect(countriesAt([-30, 30])).toEqual([]); // the Atlantic
  });

  it("have no line inside a country whose parts were joined", () => {
    for (const code of ["CY", "SO", "UA", "EH"]) expect(ringsOf(code), code).toBe(1);
  });

  it("leave out what lies below the cut, and mark it at the lower edge", () => {
    expect(outlines.map(([code]) => code)).not.toContain("AQ");
    const [, , y = 0] = points.find(([code]) => code === "AQ") ?? [];
    expect(y).toBeGreaterThan(HEIGHT - 5);
    expect(y).toBeLessThanOrEqual(HEIGHT);
  });
});

// --- a made-up world ----------------------------------------------------------------------------

const square = (west: number, south: number, size: number): Position[] => [
  [west, south],
  [west, south + size],
  [west + size, south + size],
  [west + size, south],
  [west, south],
];
const feature = (iso: string, a3: string, polygons: Position[][][], label: Position = [0, 0]) => ({
  properties: { NAME: a3, ISO_A2_EH: iso, ADM0_A3: a3, LABEL_X: label[0], LABEL_Y: label[1] },
  geometry: { type: "MultiPolygon", coordinates: polygons },
});

/** What the tables ask of any source: the parts they move, and Morocco with its south's corners. */
const crimea = square(33, 44.5, 1);
const guiana = square(-54, 3, 2);
const svalbard = [square(11, 77, 1), square(15, 77, 1), square(20, 77, 1)];
const morocco: Position[] = [
  [-8.666, 27.656],
  [-9, 22],
  [-16, 22],
  [-13.122, 27.654],
  [-6, 35],
  [-8.666, 27.656],
];
const world = (...more: ReturnType<typeof feature>[]) => ({
  features: [
    feature("FR", "FRA", [[guiana], [square(0, 43, 6)]]),
    feature("NO", "NOR", [[square(8, 59, 4)], ...svalbard.map((ring) => [ring])]),
    feature("RU", "RUS", [[square(40, 50, 10)], [crimea]]),
    feature("UA", "UKR", [[square(25, 47, 5)]]),
    feature("MA", "MAR", [[morocco]]),
    ...more,
  ],
});
const nowhere = { features: [] };

describe("drawing a world", () => {
  it("moves, cuts and joins by the tables", () => {
    const { outlines: drawn } = drawWorld(
      world(
        feature("CY", "CYP", [[square(32, 34, 1)]]),
        // Beside it, without a code of its own.
        feature("-99", "CYN", [[square(32, 35, 1)]]),
      ),
      nowhere,
    );
    const count = (code: string) => rings(drawn.find((each) => each.code === code)?.d ?? "").length;
    expect(drawn.map(({ code }) => code)).toEqual([
      "CY",
      "EH",
      "FR",
      "GF",
      "MA",
      "NO",
      "RU",
      "SJ",
      "UA",
    ]);
    expect(count("FR")).toBe(1);
    expect(count("SJ")).toBe(3);
    expect(count("RU")).toBe(1);
    expect(count("UA")).toBe(2);
    expect(count("CY")).toBe(1);
  });

  it("gives a point only to what has no outline, at the lower edge where it lies below", () => {
    const { points: drawn } = drawWorld(world(), {
      features: [
        feature("RU", "RUS", [], [90, 60]),
        feature("SG", "SGP", [], [103.8, 1.35]),
        feature("AQ", "ATA", [], [30, -80]),
      ],
    });
    const at = (code: string) => drawn.find((each) => each.code === code)?.at;
    expect(at("RU")).toBeUndefined();
    expect(at("SG")).toEqual(pointOnMap([103.8, 1.35]));
    expect(at("AQ")).toEqual(pointOnMap([30, -59]));
    // Parts of France in the source, with a code of their own.
    expect(at("RE")).toBeDefined();
  });

  it("takes the box of a country's largest part", () => {
    const { outlines: drawn } = drawWorld(
      world(feature("US", "USA", [[square(-160, 60, 2)], [square(-110, 35, 9)]])),
      nowhere,
    );
    const [left, top, right, bottom] = drawn.find(({ code }) => code === "US")?.box ?? [0, 0, 0, 0];
    const [west, south] = pointOnMap([-110, 35]);
    expect(left).toBeGreaterThanOrEqual(Math.floor(west));
    expect(bottom).toBe(Math.ceil(south));
    expect(right - left).toBeLessThan(40);
    expect(bottom - top).toBeLessThan(40);
  });

  it("refuses a source it does not understand, and says why", () => {
    expect(() => drawWorld({}, nowhere)).toThrow("Expected a list of features");
    expect(() => drawWorld(world(feature("-99", "ABC", [])), nowhere)).toThrow(
      "ABC has no ISO code",
    );
    expect(() => drawWorld(nowhere, nowhere)).toThrow("FR has 0 parts to move to GF, not 1");
    expect(() =>
      drawWorld(world(feature("FJ", "FJI", [[[...square(170, -18, 5), [-179, -18]]]])), nowhere),
    ).toThrow("FJ runs across the map's edge");
  });

  it("joins two rings along their border, whichever way each runs", () => {
    const left = square(0, 0, 1);
    const right = square(1, 0, 1);
    for (const other of [right, right.toReversed()]) {
      const ring = union(left, other);
      expect(ring).toHaveLength(7);
      expect(ring[0]).toEqual(ring.at(-1));
    }
    expect(() => union(left, square(5, 5, 1))).toThrow("do not join into one");
  });

  it("writes a file that says where it comes from, and the same one every time", () => {
    const text = renderWorldMap(drawWorld(world(), nowhere), "a test");
    expect(text).toContain("naturalearthdata.com), which is in the public domain: a test.");
    expect(text).toContain(`export const HEIGHT = ${DRAWN_HEIGHT};`);
    expect(text).toBe(renderWorldMap(drawWorld(world(), nowhere), "a test"));
  });
});

describe("the projection", () => {
  it("keeps areas: a square degree in the north is as much smaller as it is on the globe", () => {
    const area = (lat: number) => {
      const [, low] = equalEarth(0, lat - 0.5);
      const [, high] = equalEarth(0, lat + 0.5);
      return equalEarth(1, lat)[0] * (high - low);
    };
    expect(area(60) / area(0)).toBeCloseTo(Math.cos(Math.PI / 3), 3);
  });

  it("is centred on Greenwich and the equator", () => {
    const [x, y] = equalEarth(0, 0);
    expect(x).toBeCloseTo(0);
    expect(y).toBeCloseTo(0);
    expect(equalEarth(-20, -30)).toEqual(equalEarth(20, 30).map((each) => -each));
  });
});
