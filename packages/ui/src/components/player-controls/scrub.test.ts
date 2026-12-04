import { describe, expect, it } from "vitest";

import { arrowWay, clampTime, lengthOf, seekByArrow } from "./scrub";

describe("lengthOf", () => {
  it("keeps a length, and makes none of what cannot be played", () => {
    expect(lengthOf(190_000)).toBe(190_000);
    expect(lengthOf(0)).toBe(0);
    expect(lengthOf(-1)).toBe(0);
    expect(lengthOf(Number.NaN)).toBe(0);
    expect(lengthOf(Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe("clampTime", () => {
  it("keeps a time within the start and the length", () => {
    expect(clampTime(42_000, 190_000)).toBe(42_000);
    expect(clampTime(-500, 190_000)).toBe(0);
    expect(clampTime(200_000, 190_000)).toBe(190_000);
    expect(clampTime(190_000, 190_000)).toBe(190_000);
  });

  it("reads what is not a number as the start", () => {
    expect(clampTime(Number.NaN, 190_000)).toBe(0);
    expect(clampTime(Number.POSITIVE_INFINITY, 190_000)).toBe(0);
    expect(clampTime(42_000, Number.NaN)).toBe(0);
    expect(clampTime(42_000, -1)).toBe(0);
    expect(clampTime(42_000, 0)).toBe(0);
  });
});

describe("arrowWay", () => {
  it("moves on with right and up, back with left and down", () => {
    expect(arrowWay("ArrowRight")).toBe(1);
    expect(arrowWay("ArrowUp")).toBe(1);
    expect(arrowWay("ArrowLeft")).toBe(-1);
    expect(arrowWay("ArrowDown")).toBe(-1);
  });

  it("turns left and right round in a right-to-left page, not up and down", () => {
    expect(arrowWay("ArrowRight", true)).toBe(-1);
    expect(arrowWay("ArrowLeft", true)).toBe(1);
    expect(arrowWay("ArrowUp", true)).toBe(1);
    expect(arrowWay("ArrowDown", true)).toBe(-1);
  });

  it("leaves every other key alone", () => {
    for (const key of ["Home", "End", "PageUp", "PageDown", " ", "k", ""]) {
      expect(arrowWay(key)).toBe(0);
    }
  });
});

describe("seekByArrow", () => {
  it("seeks by the step, on and back", () => {
    expect(seekByArrow("ArrowRight", 42_000, 190_000, 5000)).toBe(47_000);
    expect(seekByArrow("ArrowLeft", 42_000, 190_000, 5000)).toBe(37_000);
  });

  it("stops at the start and at the end", () => {
    expect(seekByArrow("ArrowLeft", 3000, 190_000, 5000)).toBe(0);
    expect(seekByArrow("ArrowRight", 188_000, 190_000, 5000)).toBe(190_000);
    expect(seekByArrow("ArrowRight", 190_000, 190_000, 5000)).toBe(190_000);
  });

  it("starts from a time kept within the span", () => {
    expect(seekByArrow("ArrowLeft", 250_000, 190_000, 5000)).toBe(185_000);
    expect(seekByArrow("ArrowRight", Number.NaN, 190_000, 5000)).toBe(5000);
  });

  it("is null for a key that is not an arrow", () => {
    expect(seekByArrow("Home", 42_000, 190_000, 5000)).toBeNull();
    expect(seekByArrow("End", 42_000, 190_000, 5000)).toBeNull();
  });
});
