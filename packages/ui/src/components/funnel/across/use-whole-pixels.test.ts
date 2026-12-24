import { describe, expect, it } from "vitest";

import { toWhole } from "./use-whole-pixels";

/** Whether a place that is moved by its way to the next whole pixel stands on one, to the 64th part of a px. */
const lands = (place: number, dots: number) =>
  Math.abs(((place + toWhole(place, dots)) * dots) % 1) < dots / 64;

describe("the way to the next whole pixel", () => {
  it("is less than half of one, to either side", () => {
    expect(toWhole(10.25, 1)).toBe(-0.25);
    expect(toWhole(10.75, 1)).toBe(0.25);
    expect(toWhole(10, 1)).toBe(0);
  });

  it("is counted in the screen's own pixels", () => {
    expect(toWhole(10.25, 2)).toBe(0.25);
    expect(toWhole(10.5, 2)).toBe(0);
    expect(toWhole(10.34375, 3)).toBe(-0.015625);
  });

  it("ends on a whole one from any place an engine can lay a box at", () => {
    for (let at = 0; at < 64; at++)
      for (const dots of [1, 2]) expect(lands(200 + at / 64, dots), `${at} / 64`).toBe(true);
  });
});
