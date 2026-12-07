import { describe, expect, it } from "vitest";

import { edgeBand, edgeMax, edgeSpeed, ramp, stepScroll } from "./auto-scroll";

describe("auto-scroll", () => {
  it("is still outside the bands", () => {
    expect(edgeSpeed(500, 0, 1000, 80, 1000)).toBe(0);
  });

  it("grows with the square of the depth into a band, either way", () => {
    expect(edgeSpeed(960, 0, 1000, 80, 1000)).toBeCloseTo(250);
    expect(edgeSpeed(1000, 0, 1000, 80, 1000)).toBe(1000);
    expect(edgeSpeed(1200, 0, 1000, 80, 1000)).toBe(1000);
    expect(edgeSpeed(40, 0, 1000, 80, 1000)).toBeCloseTo(-250);
  });

  it("does not scroll a box too small for two bands", () => {
    expect(edgeSpeed(10, 0, 120, 80, 1000)).toBe(0);
  });

  it("starts at a quarter and reaches full speed in 300ms", () => {
    expect(ramp(0)).toBe(0.25);
    expect(ramp(150)).toBeCloseTo(0.625);
    expect(ramp(300)).toBe(1);
    expect(ramp(900)).toBe(1);
  });

  it("never steps past what is left, nor leaps on a long frame", () => {
    expect(stepScroll(1000, 1 / 60, 500, 500)).toBeCloseTo(16.67, 1);
    expect(stepScroll(1000, 1, 500, 500)).toBeCloseTo(33.33, 1);
    expect(stepScroll(1000, 1 / 60, 500, 4)).toBe(4);
    expect(stepScroll(-1000, 1 / 60, 3, 500)).toBe(-3);
  });

  it("keeps its band and speed in reach on a phone and on a wide screen", () => {
    expect(edgeBand(390, true)).toBe(56);
    expect(edgeBand(390, false)).toBe(46.8);
    expect(edgeBand(2000, false)).toBe(96);
    expect(edgeMax(200)).toBe(800);
    expect(edgeMax(2000)).toBe(2400);
  });
});
