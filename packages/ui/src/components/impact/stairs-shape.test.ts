import { describe, expect, it } from "vitest";

import { fixed } from "@/internal/chart/path";

import { curveAt, stairs, sweep } from "./stairs-shape";

describe("sweep", () => {
  const points = (...ys: number[]) => ys.map((y, at) => ({ x: at / (ys.length - 1), y }));

  it("goes from the level it found to the one it reached", () => {
    expect(sweep(points(1, 0.6, 0.2, 0))).toMatchObject({ start: 0, x: 1, found: 1, foot: 0 });
  });

  it("is steep at once where it came in a rush, and leans where it came late", () => {
    expect(sweep(points(1, 0.1, 0.05, 0.02, 0)).handle).toBeLessThan(0.5);
    expect(sweep(points(1, 0.98, 0.95, 0.9, 0)).handle).toBeGreaterThan(0.5);
  });

  it("never bends back, also for days that went the other way", () => {
    for (const ys of [
      [0.5, 0.9, 0.1, 0.4],
      [0.5, 0.5, 0.5],
      [0.2, 0.9, 0.3, 0.8],
    ]) {
      // With both handles between its ends a cubic runs forward only.
      const { handle } = sweep(points(...ys));
      expect(handle).toBeGreaterThanOrEqual(0);
      expect(handle).toBeLessThanOrEqual(1);
    }
  });
});

describe("curveAt", () => {
  const curve = { start: 0.2, x: 0.6, handle: 0.4, found: 1, foot: 0 };

  it("is level on both sides of the step, and halfway up in its middle", () => {
    expect(curveAt(curve, 0.1)).toBe(1);
    expect(curveAt(curve, 0.7)).toBe(0);
    expect(curveAt(curve, 0.4)).toBeCloseTo(0.5, 3);
  });

  it("only ever goes the way of its step", () => {
    const heights = Array.from({ length: 21 }, (_, at) => curveAt(curve, 0.2 + at * 0.02));
    expect(heights).toEqual(heights.toSorted((a, b) => b - a));
  });
});

describe("stairs", () => {
  const xs = [0.1, 0.3, 0.5, 0.7, 0.9];

  it("draws a step per event and a tread between two of them, none on the usual itself", () => {
    const { steps, treads } = stairs(
      xs,
      [1, 0.5, 0.5, 0.5, 0],
      [
        { key: 7, from: 1, to: 1 },
        { key: 9, from: 4, to: 4 },
      ],
      1,
    );
    expect(steps.map(({ key }) => key)).toEqual([7, 9]);
    expect(steps[0]!.line).toMatch(/^M100,1000C/);
    expect(steps[0]!.body).toBe(`${steps[0]!.line}V1000Z`);
    expect(treads).toBe("M300,500H700M900,0H1000");
  });

  it("starts on the line of the usual where the first day is an event's", () => {
    const { steps } = stairs(xs, [0, 0, 0, 0, 0], [{ key: 1, from: 0, to: 0 }], 1);
    expect(steps[0]!.line).toMatch(/^M0,1000C/);
  });
});

describe("a step of a day or two", () => {
  it("is upright, and its tread leads up to it", () => {
    const xs = Array.from({ length: 365 }, (_, day) => (day + 0.5) / 365);
    const heights = xs.map((_, day) => (day < 100 ? 1 : day < 200 ? 0.5 : 0));
    const { steps, treads } = stairs(
      xs,
      heights,
      [
        { key: 0, from: 100, to: 100 },
        { key: 1, from: 200, to: 200 },
      ],
      1,
    );
    expect(steps.map(({ start, x }) => start === x)).toEqual([true, true]);
    expect(treads).toBe(
      `M${fixed(xs[100]!)},${fixed(0.5)}H${fixed(xs[200]!)}M${fixed(xs[200]!)},${fixed(0)}H${fixed(1)}`,
    );
  });

  it("leans where a day is wide enough to be seen", () => {
    expect(
      sweep([
        { x: 0, y: 1 },
        { x: 0.01, y: 0 },
      ]).start,
    ).toBe(0);
  });
});
