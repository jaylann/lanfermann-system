import { describe, expect, it } from "vitest";

import { begunWidth, countGiven, extent, flatWidth, gapFor, starPlaces } from "./star-value";

describe("the stars given", () => {
  it("are whole ones and the one that has begun", () => {
    expect(countGiven(4)).toEqual({ max: 5, given: 4, whole: 4, begun: 0 });
    expect(countGiven(4.6)).toEqual({ max: 5, given: 4.6, whole: 4, begun: 0.6 });
    expect(countGiven(0.5)).toEqual({ max: 5, given: 0.5, whole: 0, begun: 0.5 });
  });

  it("stay within 0 and the most there are", () => {
    expect(countGiven(-1)).toMatchObject({ given: 0, whole: 0, begun: 0 });
    expect(countGiven(7)).toMatchObject({ given: 5, whole: 5, begun: 0 });
    expect(countGiven(Infinity)).toMatchObject({ given: 5, whole: 5, begun: 0 });
    expect(countGiven(7, 10)).toMatchObject({ max: 10, given: 7, whole: 7 });
    expect(countGiven(Number.NaN)).toMatchObject({ given: 0, whole: 0, begun: 0 });
  });

  it("are drawn from the number that is said, two decimals of it", () => {
    expect(countGiven(4.996)).toEqual({ max: 5, given: 5, whole: 5, begun: 0 });
    expect(countGiven(4.994)).toEqual({ max: 5, given: 4.99, whole: 4, begun: 0.99 });
    expect(countGiven(3.004)).toEqual({ max: 5, given: 3, whole: 3, begun: 0 });
  });

  it("are at least one, and a whole number of them", () => {
    expect(countGiven(1, 0).max).toBe(1);
    expect(countGiven(1, -3).max).toBe(1);
    expect(countGiven(1, 4.6).max).toBe(5);
    expect(countGiven(1, Number.NaN).max).toBe(5);
  });
});

describe.each([10, 14, 20, 24, 32, 48, 96])("a begun star at %spx", (size) => {
  const width = (begun: number) => begunWidth(begun, size);
  const FILLS = Array.from({ length: 99 }, (_, index) => (index + 1) / 100);

  it("never fills less the more of it is given", () => {
    const widths = FILLS.map(width);
    expect(widths).toEqual(widths.toSorted((a, b) => a - b));
    expect(width(0.5)).toBeCloseTo(0.5, 1);
  });

  it("keeps a part of either kind that can be seen", () => {
    for (const fill of FILLS) {
      expect(width(fill)).toBeGreaterThan(0.27);
      expect(width(fill)).toBeLessThan(0.73);
    }
  });

  it("is about half in forced colours, where an end would close up", () => {
    for (const fill of FILLS) {
      expect(flatWidth(width(fill))).toBeGreaterThan(0.4);
      expect(flatWidth(width(fill))).toBeLessThan(0.6);
    }
    expect(flatWidth(width(0.5))).toBe(width(0.5));
  });

  it("is cut on half a pixel", () => {
    for (const fill of FILLS)
      expect(width(fill) * size * 2).toBeCloseTo(Math.round(width(fill) * size * 2));
  });
});

describe("a begun star in a row of text", () => {
  it("tells a quarter, a half and three quarters apart", () => {
    const widths = [0.25, 0.4, 0.5, 0.6, 0.75].map((fill) => begunWidth(fill, 14));
    expect(new Set(widths).size).toBe(widths.length);
  });
});

describe("the places of the stars", () => {
  /** Where each star stands, as `column,row`. */
  const at = (...args: Parameters<typeof starPlaces>) =>
    starPlaces(...args)
      .places.map(({ column, row }) => `${column},${row}`)
      .join(" ");

  it("are one row where nobody says", () => {
    expect(starPlaces(5, {})).toMatchObject({ columns: 5, rows: 1 });
    expect(at(3, {})).toBe("0,0 1,0 2,0");
  });

  it("are counted along the lines with columns, the last line short", () => {
    expect(starPlaces(5, { columns: 2 })).toMatchObject({ columns: 2, rows: 3 });
    expect(at(5, { columns: 2 })).toBe("0,0 1,0 0,1 1,1 0,2");
  });

  it("are counted down the columns with rows, the last column short", () => {
    expect(starPlaces(5, { rows: 2 })).toMatchObject({ columns: 3, rows: 2 });
    expect(at(5, { rows: 2 })).toBe("0,0 0,1 1,0 1,1 2,0");
  });

  it("take no room for stars that are not there", () => {
    expect(starPlaces(3, { columns: 7 })).toMatchObject({ columns: 3, rows: 1 });
    expect(starPlaces(3, { rows: 7 })).toMatchObject({ columns: 1, rows: 3 });
  });

  it("are lines of at least one", () => {
    expect(starPlaces(3, { columns: -2 })).toMatchObject({ columns: 1, rows: 3 });
    expect(starPlaces(3, { columns: 0 })).toMatchObject({ rows: 1 });
    expect(starPlaces(3, { rows: Number.NaN })).toMatchObject({ rows: 3 });
  });
});

describe("the length of a row", () => {
  it("is its stars and the gaps between them", () => {
    expect([1, 2, 5].map((count) => extent(count, 20, 4))).toEqual([20, 44, 116]);
    expect(extent(5, 20)).toBe(112);
  });
});

describe("the gap", () => {
  it("follows the size, 2px at the least", () => {
    expect([8, 14, 20, 32, 48].map(gapFor)).toEqual([2, 2, 3, 4, 7]);
  });
});
