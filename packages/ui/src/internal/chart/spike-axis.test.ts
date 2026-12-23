import { describe, expect, it } from "vitest";

import type { MaybePoint } from "./path";
import { cutsOf, placeOn, spikeAxis } from "./spike-axis";

const weeks = [180, 210, 240, 190, 260, 300, 280, 220, 250, 240, 230, 260, 270];

describe("the axis of a line held against its usual level", () => {
  it("is even without a spike: nought, and one round number under the highest value", () => {
    const axis = spikeAxis(weeks, weeks)!;
    expect(axis.bend).toBeUndefined();
    expect(axis.ticks).toEqual([0, 200]);
    expect(placeOn(axis, 0)).toBe(0);
    expect(placeOn(axis, 300)).toBeLessThanOrEqual(1);
    expect(placeOn(axis, 300)).toBeGreaterThan(0.85);
  });

  it("gives way for a start many times the rest, whose tip stands at the head", () => {
    const axis = spikeAxis([2310, ...weeks], weeks)!;
    expect(axis.ticks).toEqual([0, 200, 2310]);
    expect(placeOn(axis, 2310)).toBe(1);
    // The weeks that are held against their usual keep most of the height.
    expect(placeOn(axis, 300)).toBeCloseTo(0.68, 1);
    expect(placeOn(axis, axis.bend!.value)).toBeCloseTo(axis.bend!.at);
  });

  it("never turns the order of two values round", () => {
    const axis = spikeAxis([2310, ...weeks], weeks)!;
    const places = [0, 50, 200, 318, 319, 900, 2310].map((value) => placeOn(axis, value));
    expect(places).toEqual(places.toSorted((a, b) => a - b));
  });

  it("does not give way for a week that is only a good one", () => {
    expect(spikeAxis([...weeks, 580], weeks)!.bend).toBeUndefined();
    expect(spikeAxis([...weeks, 620], weeks)!.bend).toBeDefined();
    // One that is held against its usual is what the line is about: it stays until four times the rest.
    expect(spikeAxis([...weeks, 900], [...weeks, 900])!.bend).toBeUndefined();
    expect(spikeAxis([...weeks, 1300], [...weeks, 1300])!.bend).toBeDefined();
  });

  it("keeps its round number clear of the bend", () => {
    for (const top of [210, 212, 525, 1050]) {
      const axis = spikeAxis([top * 10, top, top * 0.8], [top, top * 0.8])!;
      const [, round] = axis.ticks;
      expect(axis.bend!.at - placeOn(axis, round!)).toBeGreaterThan(0.08);
    }
  });

  it("has nought alone where nothing came in, and none of its own without a value or below zero", () => {
    expect(spikeAxis([0, 0, 0], [0])).toEqual({ domain: [0, 1], ticks: [0] });
    expect(spikeAxis([], [])).toBeUndefined();
    expect(spikeAxis([-4, 10], [])).toBeUndefined();
  });

  it("marks whole numbers only where there are no others", () => {
    expect(spikeAxis([0, 1, 1], [1], { integer: true })!.ticks).toEqual([0, 1]);
    expect(spikeAxis([0.2, 0.7], [0.4])!.ticks).toEqual([0, 0.5]);
  });
});

describe("where a line is cut", () => {
  const point = (x: number, up: number): MaybePoint => ({ x, y: 1 - up });

  it("is where it passes the bend, once down and once up", () => {
    const line = [point(0, 1), point(0.25, 0.2), point(0.5, 0.3), point(0.75, 0.2), point(1, 1)];
    expect(cutsOf(line, 0.6, "linear")).toEqual([
      { x: expect.closeTo(0.125) as number, slope: expect.closeTo(-3.2) as number },
      { x: expect.closeTo(0.875) as number, slope: expect.closeTo(3.2) as number },
    ]);
  });

  it("lies on the curve that is drawn, between its two points", () => {
    const [at] = cutsOf([point(0, 1), point(0.5, 0.2), point(1, 0.2)], 0.72, "smooth");
    expect(at!.x).toBeGreaterThan(0);
    expect(at!.x).toBeLessThan(0.25);
    expect(at!.slope).toBeLessThan(0);
  });

  it("is nowhere on a line that stays under it, or across a gap", () => {
    expect(cutsOf([point(0, 0.2), point(1, 0.5)], 0.72, "smooth")).toEqual([]);
    expect(cutsOf([point(0, 1), null, point(1, 0.2)], 0.72, "smooth")).toEqual([]);
  });
});
