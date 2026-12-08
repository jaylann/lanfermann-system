import { describe, expect, it } from "vitest";

import { clampTime, isArrow, lengthOf, scrubStep, seekBy } from "./scrub";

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

describe("isArrow", () => {
  it("knows the four arrows and nothing else", () => {
    for (const key of ["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown"]) {
      expect(isArrow(key)).toBe(true);
    }
    for (const key of ["Home", "End", "PageUp", "PageDown", " ", "k", ""]) {
      expect(isArrow(key)).toBe(false);
    }
  });
});

describe("seekBy", () => {
  it("seeks by the step the way the move goes, however far that was", () => {
    expect(seekBy(42_000, 1, 5000, 190_000)).toBe(47_000);
    expect(seekBy(42_000, 100, 5000, 190_000)).toBe(47_000);
    expect(seekBy(42_000, -1, 5000, 190_000)).toBe(37_000);
    expect(seekBy(42_000, -0.4, 5000, 190_000)).toBe(37_000);
  });

  it("stays put without a way", () => {
    expect(seekBy(42_000, 0, 5000, 190_000)).toBe(42_000);
  });

  it("stops at the start and at the end", () => {
    expect(seekBy(3000, -1, 5000, 190_000)).toBe(0);
    expect(seekBy(188_000, 1, 5000, 190_000)).toBe(190_000);
    expect(seekBy(190_000, 1, 5000, 190_000)).toBe(190_000);
  });

  it("starts from a time kept within the span", () => {
    expect(seekBy(250_000, -1, 5000, 190_000)).toBe(185_000);
    expect(seekBy(Number.NaN, 1, 5000, 190_000)).toBe(5000);
  });
});

describe("scrubStep", () => {
  it("is a thousandth of the span in whole milliseconds", () => {
    expect(scrubStep(3000)).toBe(3);
    expect(scrubStep(12_345)).toBe(12);
    expect(scrubStep(50_000)).toBe(50);
  });

  it("is a tenth of a second at the most, from 100 seconds on", () => {
    expect(scrubStep(100_000)).toBe(100);
    expect(scrubStep(190_000)).toBe(100);
    expect(scrubStep(4_200_000)).toBe(100);
  });

  it("is a millisecond at the least, also with no length", () => {
    expect(scrubStep(400)).toBe(1);
    expect(scrubStep(0)).toBe(1);
    expect(scrubStep(Number.NaN)).toBe(1);
  });
});
