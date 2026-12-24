import { describe, expect, it } from "vitest";

import { GRID, lip, outline } from "./star-shape";

/** The points a path goes through: two for each round tip, one for a notch. */
const points = (path: string) =>
  [...path.matchAll(/[ML ](-?[\d.]+) (-?[\d.]+)(?=[AL]|Z)/g)].map(([, x, y]) => ({
    x: Number(x),
    y: Number(y),
  }));
const spread = (path: string, along: "x" | "y") => {
  const values = points(path).map((point) => point[along]);
  return { least: Math.min(...values), most: Math.max(...values) };
};

describe("the outline of a star", () => {
  it("has five round tips and five notches", () => {
    expect(points(outline(0))).toHaveLength(15);
    expect(outline(0).match(/A/g)).toHaveLength(5);
    expect(outline(0)).not.toContain("NaN");
  });

  it("stays on its grid and is as wide on either side", () => {
    const [x, y] = [spread(outline(0), "x"), spread(outline(0), "y")];
    for (const value of [x.least, x.most, y.least, y.most]) {
      expect(value).toBeGreaterThan(0);
      expect(value).toBeLessThan(GRID);
    }
    expect(Math.abs(x.least + x.most - GRID)).toBeLessThanOrEqual(1);
  });

  it("grows outside itself and shrinks within", () => {
    const width = (inset: number) => {
      const { least, most } = spread(outline(inset), "x");
      return most - least;
    };
    expect(width(-40)).toBeGreaterThan(width(0));
    expect(width(40)).toBeLessThan(width(0));
  });

  it("has sharp tips where an inset is deeper than they are round", () => {
    expect(outline(120)).not.toContain("A");
    expect(points(outline(120))).toHaveLength(10);
  });
});

describe("a lip", () => {
  /** The edge of the face the light leaves: the second of the two outlines. */
  const inner = (wide: number) => points(lip(wide)).slice(15);
  const whole = points(outline(0));
  it("runs along the upper edges for light and along the lower ones for shade", () => {
    const upper = inner(80).filter(({ y }, index) => y - whole[index]!.y > 4);
    const lower = inner(-80).filter(({ y }, index) => y - whole[index]!.y < -4);
    expect(upper.length).toBeGreaterThan(3);
    expect(lower.length).toBeGreaterThan(3);
    // Neither moves an edge away from its light: nothing leaves the star.
    expect(inner(80).every(({ y }, index) => y - whole[index]!.y > -15)).toBe(true);
    expect(inner(-80).every(({ y }, index) => y - whole[index]!.y < 15)).toBe(true);
  });

  it("begins where it is told, and is nothing where it would end before that", () => {
    const both = points(lip(80, 20));
    const [begins, ends] = [both.slice(0, 15), both.slice(15)];
    expect(begins[0]!.y).toBeGreaterThan(whole[0]!.y);
    // Its lower edges get no light: both outlines are the same there, so nothing is drawn.
    const lowest = Math.max(...begins.map(({ y }) => y));
    expect(Math.max(...ends.map(({ y }) => y))).toBe(lowest);
  });

  it("is nothing where it has no width", () => {
    expect(inner(0)).toEqual(whole);
  });
});
