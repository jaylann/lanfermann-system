import { describe, expect, it } from "vitest";

import { begunWidth, starsGiven, starsWidth } from "./rating-value";

describe("the stars of a rating", () => {
  it("are whole ones and the one that has begun", () => {
    expect(starsGiven(4)).toEqual({ max: 5, given: 4, whole: 4, begun: 0 });
    expect(starsGiven(4.4)).toEqual({ max: 5, given: 4.4, whole: 4, begun: 0.4 });
    expect(starsGiven(0.5)).toEqual({ max: 5, given: 0.5, whole: 0, begun: 0.5 });
  });

  it("stay within 0 and the most there are", () => {
    expect(starsGiven(-1)).toMatchObject({ given: 0, whole: 0, begun: 0 });
    expect(starsGiven(7)).toMatchObject({ given: 5, whole: 5, begun: 0 });
    expect(starsGiven(Infinity)).toMatchObject({ given: 5, whole: 5, begun: 0 });
    expect(starsGiven(7, 10)).toMatchObject({ max: 10, given: 7, whole: 7 });
  });

  it("are none without a rating, which is not a rating of 0", () => {
    expect(starsGiven(null)).toEqual({ max: 5, given: null, whole: 0, begun: 0 });
    expect(starsGiven(Number.NaN)).toEqual({ max: 5, given: null, whole: 0, begun: 0 });
    expect(starsGiven(0).given).toBe(0);
  });

  it("are drawn from the number that is said, two decimals of it", () => {
    expect(starsGiven(4.996)).toEqual({ max: 5, given: 5, whole: 5, begun: 0 });
    expect(starsGiven(4.994)).toEqual({ max: 5, given: 4.99, whole: 4, begun: 0.99 });
    expect(starsGiven(3.004)).toEqual({ max: 5, given: 3, whole: 3, begun: 0 });
  });

  it("are at least one, and a whole number of them", () => {
    expect(starsGiven(1, 0).max).toBe(1);
    expect(starsGiven(1, -3).max).toBe(1);
    expect(starsGiven(1, 4.6).max).toBe(5);
    expect(starsGiven(1, Number.NaN).max).toBe(5);
  });
});

describe.each(["sm", "md"] as const)("a begun star at %s", (size) => {
  const width = (begun: number) => begunWidth(begun, size);

  it("fills further the more of it is given", () => {
    const widths = [0.25, 0.4, 0.5, 0.6, 0.75].map(width);
    expect(widths).toEqual(widths.toSorted((a, b) => a - b));
    expect(new Set(widths).size).toBe(widths.length);
    expect(width(0.5)).toBeCloseTo(0.5);
  });

  it("is never an empty star nor a whole one", () => {
    expect(width(0.01)).toBeGreaterThan(0.2);
    expect(width(0.99)).toBeLessThan(0.8);
  });
});

describe("a begun star's size", () => {
  it("lets a large one come nearer to whole and to empty", () => {
    expect(begunWidth(0.95, "md")).toBeGreaterThan(begunWidth(0.95, "sm"));
    expect(begunWidth(0.05, "md")).toBeLessThan(begunWidth(0.05, "sm"));
    expect(begunWidth(0.4, "md")).toBe(begunWidth(0.4, "sm"));
  });
});

describe("the width of a row of stars", () => {
  it("holds every star and the gaps between them", () => {
    expect(starsWidth(5)).toBe(78);
    expect(starsWidth(5, "md")).toBe(112);
    expect(starsWidth(1)).toBe(14);
  });
});
