import { describe, expect, it } from "vitest";

import {
  bands,
  extent,
  linesFor,
  MAX_LINES,
  nearest,
  niceStep,
  rankAxis,
  share,
  valueAxis,
} from "./scale";

describe("the extent of values", () => {
  it("skips gaps", () => {
    expect(extent([3, null, -2, undefined, Number.NaN, 7])).toEqual([-2, 7]);
  });

  it("is nothing without a value", () => {
    expect(extent([null, undefined])).toBeUndefined();
  });
});

describe("a round step", () => {
  it.each([
    [10, 4, 2.5],
    [12_480, 4, 5000],
    [1, 4, 0.25],
    [0.3, 3, 0.1],
    [100, 5, 20],
  ])("marks %s in about %s parts with %s", (span, count, step) => {
    expect(niceStep(span, count)).toBeCloseTo(step, 10);
  });
});

describe("a value axis", () => {
  it("encloses the values from zero with round lines", () => {
    expect(valueAxis([1200, 12_480])).toEqual({
      domain: [0, 15_000],
      ticks: [0, 5000, 10_000, 15_000],
    });
  });

  it("may float when zero is not asked for", () => {
    const { domain, ticks } = valueAxis([96, 104], { zero: false });
    expect(domain[0]).toBeLessThanOrEqual(96);
    expect(domain[1]).toBeGreaterThanOrEqual(104);
    expect(ticks[0]).toBeGreaterThan(0);
  });

  it("reaches below zero for losses", () => {
    const { domain, ticks } = valueAxis([-320, 900]);
    expect(domain[0]).toBeLessThanOrEqual(-320);
    expect(ticks).toContain(0);
  });

  it("gives equal values room", () => {
    expect(valueAxis([5, 5]).domain).toEqual([0, 6]);
    expect(valueAxis([0, 0]).domain).toEqual([0, 1]);
    const floating = valueAxis([5, 5], { zero: false });
    expect(floating.domain[0]).toBeLessThan(5);
    expect(floating.domain[1]).toBeGreaterThan(5);
  });

  it("has no float noise in its lines", () => {
    for (const tick of valueAxis([0, 0.7], { count: 7 }).ticks) {
      expect(String(tick).length).toBeLessThanOrEqual(4);
    }
  });

  it("stands at nothing at all without values", () => {
    expect(valueAxis(undefined)).toEqual({ domain: [0, 1], ticks: [0, 0.25, 0.5, 0.75, 1] });
  });
});

describe("a value axis of whole numbers", () => {
  it.each<[top: number, ticks: number[]]>([
    [0, [0, 1]],
    [1, [0, 1]],
    [3, [0, 1, 2, 3]],
    [7, [0, 2, 4, 6, 8]],
    [10, [0, 5, 10]],
    [24, [0, 10, 20, 30]],
  ])("marks a top of %s with %j", (top, ticks) => {
    expect(valueAxis([0, top], { integer: true }).ticks).toEqual(ticks);
  });

  it("never steps by less than one, in fewer lines too", () => {
    expect(valueAxis([0, 1], { integer: true, count: 3 }).ticks).toEqual([0, 1]);
    expect(valueAxis([0, 2], { integer: true, count: 3 }).ticks).toEqual([0, 1, 2]);
  });

  it("goes on to five where two and a half would not be whole", () => {
    expect(niceStep(10, 4, { integer: true })).toBe(5);
    expect(niceStep(9, 4, { integer: true })).toBe(5);
    expect(niceStep(10, 4)).toBe(2.5);
  });

  it("keeps the quarter where it is whole", () => {
    expect(niceStep(100, 4, { integer: true })).toBe(25);
    expect(valueAxis([0, 100], { integer: true }).ticks).toEqual([0, 25, 50, 75, 100]);
  });

  it("stands on whole numbers below zero and around a value of its own", () => {
    for (const ticks of [
      valueAxis([-3, 7], { integer: true }).ticks,
      valueAxis([1, 1], { integer: true, zero: false }).ticks,
      valueAxis([5, 5], { integer: true, zero: false }).ticks,
      valueAxis([0.2, 1.4], { integer: true }).ticks,
    ]) {
      expect(ticks.every(Number.isInteger)).toBe(true);
      expect(ticks.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("changes nothing for amounts large enough to count in whole steps anyway", () => {
    expect(valueAxis([1200, 12_480], { integer: true })).toEqual(valueAxis([1200, 12_480]));
  });
});

describe("a value axis at the caller's step", () => {
  it("stands on multiples of the step, from the floor to a top rounded up to one", () => {
    expect(valueAxis([0, 7], { step: 2 })).toEqual({ domain: [0, 8], ticks: [0, 2, 4, 6, 8] });
    expect(valueAxis([0, 10], { step: 2 }).ticks).toEqual([0, 2, 4, 6, 8, 10]);
  });

  it("counts in halves where the values float", () => {
    expect(valueAxis([3.9, 4.7], { zero: false, step: 0.5 })).toEqual({
      domain: [3.5, 5],
      ticks: [3.5, 4, 4.5, 5],
    });
  });

  it("reaches below zero in its steps", () => {
    expect(valueAxis([-3, 7], { step: 2.5 }).ticks).toEqual([-5, -2.5, 0, 2.5, 5, 7.5]);
  });

  it("wins over the count and over whole numbers", () => {
    expect(valueAxis([0, 3], { integer: true, step: 0.5 }).ticks).toEqual([
      0, 0.5, 1, 1.5, 2, 2.5, 3,
    ]);
    expect(valueAxis([0, 10], { count: 3, step: 1 }).ticks).toHaveLength(11);
  });

  it("has no float noise in its lines", () => {
    expect(valueAxis([0, 0.7], { step: 0.1 }).ticks).toEqual([
      0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7,
    ]);
  });

  it("gives equal values a step of room", () => {
    expect(valueAxis([0, 0], { step: 2 }).ticks).toEqual([0, 2]);
    expect(valueAxis([5, 5], { zero: false, step: 5 }).ticks).toEqual([0, 5, 10]);
  });

  it.each([0, -2, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    "ignores a step of %s and picks its own",
    (step) => {
      expect(valueAxis([0, 7], { step, integer: true })).toEqual(
        valueAxis([0, 7], { integer: true }),
      );
    },
  );

  it(`takes ${MAX_LINES} lines at the most, and picks its own step for more`, () => {
    expect(valueAxis([0, MAX_LINES - 1], { step: 1 }).ticks).toHaveLength(MAX_LINES);
    expect(valueAxis([0, MAX_LINES], { step: 1 })).toEqual(valueAxis([0, MAX_LINES]));
    // A slip of a few decimals would otherwise draw a hundred thousand lines.
    expect(valueAxis([0, 100], { step: 0.001 })).toEqual(valueAxis([0, 100]));
  });

  it("pads equal values by the caller's step, so a fair step is kept", () => {
    expect(valueAxis([1000, 1000], { zero: false, step: 10 }).ticks).toEqual([990, 1000, 1010]);
  });

  it("picks its own step where one is so large that the top falls to the floor", () => {
    expect(valueAxis([0, 7], { step: 1e10 })).toEqual(valueAxis([0, 7]));
    expect(valueAxis([0, 7], { step: 10 }).ticks).toEqual([0, 10]);
  });

  it("holds a caller's step to the lines a plot's height has room for", () => {
    expect(linesFor(240)).toBe(11);
    expect(linesFor(120)).toBe(6);
    expect(linesFor(40)).toBe(2);
    expect(linesFor(2000)).toBe(MAX_LINES);
    expect(valueAxis([0, 12], { step: 1, maxLines: linesFor(120) })).toEqual(valueAxis([0, 12]));
    expect(valueAxis([0, 4], { step: 1, maxLines: linesFor(120) }).ticks).toEqual([0, 1, 2, 3, 4]);
  });

  it("picks its own step where one so small overflows the count of lines", () => {
    expect(valueAxis([0, 1e300], { step: 1e-300 })).toEqual(valueAxis([0, 1e300]));
    expect(valueAxis([1e300, 2e300], { zero: false, step: 1e-300 })).toEqual(
      valueAxis([1e300, 2e300], { zero: false }),
    );
  });
});

describe("an axis of ranks", () => {
  it.each([
    [1, [1, 2]],
    [3, [1, 2, 3]],
    [5, [1, 2, 3, 4, 5]],
    [6, [1, 3, 5, 7]],
    [9, [1, 3, 5, 7, 9]],
    [10, [1, 5, 10]],
    [14.2, [1, 5, 10, 15]],
    [38, [1, 10, 20, 30, 40]],
    [97, [1, 25, 50, 75, 100]],
  ])("starts at 1 and stands on whole places down to a worst of %s", (worst, ticks) => {
    const axis = rankAxis([Math.min(2, worst), worst]);
    expect(axis.ticks).toEqual(ticks);
    // From its foot to its head: the first place is on top.
    expect(axis.domain).toEqual([ticks.at(-1), 1]);
    expect(share(1, axis.domain)).toBe(1);
    expect(share(ticks.at(-1)!, axis.domain)).toBeCloseTo(0, 10);
  });

  it("may float, but never above the first place", () => {
    expect(rankAxis([48, 61], { zero: false }).ticks).toEqual([45, 50, 55, 60, 65]);
    expect(rankAxis([2, 14], { zero: false }).ticks).toEqual([1, 5, 10, 15]);
    expect(rankAxis([7, 7], { zero: false }).ticks).toEqual([6, 7, 8]);
    expect(rankAxis([1, 1], { zero: false }).ticks).toEqual([1, 2]);
  });

  it("takes the caller's step: a small one counted from 1, a larger one on its multiples", () => {
    expect(rankAxis([1, 7], { step: 2 }).ticks).toEqual([1, 3, 5, 7]);
    expect(rankAxis([1, 9], { step: 3 }).ticks).toEqual([1, 4, 7, 10]);
    expect(rankAxis([1, 12], { step: 5 }).ticks).toEqual([1, 5, 10, 15]);
    expect(rankAxis([1, 12], { step: 20 }).ticks).toEqual([1, 20]);
    expect(rankAxis([1, 2], { step: 0.5 }).ticks).toEqual([1, 1.5, 2]);
  });

  it("ignores a caller's step that marks nothing, or more lines than fit", () => {
    for (const step of [0, -2, Number.NaN, Infinity, 1e-320, 0.01])
      expect(rankAxis([1, 12], { step }).ticks).toEqual([1, 5, 10, 15]);
    expect(rankAxis([1, 9], { step: 2, maxLines: 5 }).ticks).toHaveLength(5);
    expect(rankAxis([1, 12], { step: 2, maxLines: 5 }).ticks).toEqual([1, 5, 10, 15]);
  });

  it("encloses a value that is no rank, and stands without any", () => {
    const { ticks } = rankAxis([-3, 8]);
    expect(ticks[0]).toBeLessThanOrEqual(-3);
    expect(ticks.at(-1)).toBeGreaterThanOrEqual(8);
    expect(rankAxis(undefined)).toEqual({ domain: [2, 1], ticks: [1, 2] });
  });
});

describe("shares and places", () => {
  it("puts a value on its domain", () => {
    expect(share(5, [0, 10])).toBe(0.5);
    expect(share(5, [5, 5])).toBe(0);
  });

  it("splits categories into bands with half a gap at either end", () => {
    const three = bands(3, 0.3);
    expect(three).toHaveLength(3);
    expect(three[0]!.start).toBeCloseTo(0.05);
    expect(three[2]!.start + three[2]!.width).toBeCloseTo(0.95);
  });

  it("finds the nearest place", () => {
    const places = [0, 0.25, 0.5, 0.75, 1];
    expect(nearest(places, -1)).toBe(0);
    expect(nearest(places, 0.3)).toBe(1);
    expect(nearest(places, 0.4)).toBe(2);
    expect(nearest(places, 2)).toBe(4);
    expect(nearest([], 0.5)).toBe(-1);
    expect(nearest([0.5], 0.9)).toBe(0);
  });
});

describe("the highest value there can be (`max`)", () => {
  it("ends the axis on it, with a round step where one leads there", () => {
    expect(valueAxis([0, 4.7], { max: 5 }).ticks).toEqual([0, 1, 2, 3, 4, 5]);
    expect(valueAxis([4.1, 5.145], {}).domain[1]).toBeGreaterThan(5);
    expect(valueAxis([4.1, 4.9], { max: 5, zero: false }).ticks.at(-1)).toBe(5);
    expect(valueAxis([5, 5], { max: 5, zero: false }).domain[1]).toBe(5);
  });

  it("gives it a line of its own where no step does, clear of the one before", () => {
    expect(valueAxis([0, 4.4], { max: 5, step: 2 })).toEqual({
      domain: [0, 5],
      ticks: [0, 2, 4, 5],
    });
    expect(valueAxis([0, 10.1], { max: 10.2, step: 2 }).ticks).toEqual([0, 2, 4, 6, 8, 10.2]);
    // A line at half a visitor would mark what nobody can count.
    expect(valueAxis([0, 4.4], { max: 4.5, integer: true })).toMatchObject({ domain: [0, 4.5] });
    expect(valueAxis([0, 4.4], { max: 4.5, integer: true }).ticks.every(Number.isInteger)).toBe(
      true,
    );
  });

  it("changes nothing where the axis ends before it, or a value lies past it", () => {
    expect(valueAxis([1, 2], { max: 5 })).toEqual(valueAxis([1, 2]));
    expect(valueAxis([1, 6], { max: 5 })).toEqual(valueAxis([1, 6]));
    expect(valueAxis([0, 0], { max: 0 })).toEqual(valueAxis([0, 0]));
    expect(valueAxis([1, 6], { max: Number.NaN })).toEqual(valueAxis([1, 6]));
  });

  it("is the last place of a ranking", () => {
    expect(rankAxis([3, 21], { max: 23 })).toEqual({
      domain: [23, 1],
      ticks: [1, 5, 10, 15, 20, 23],
    });
    expect(rankAxis([3, 21], { max: 21 }).ticks).toEqual([1, 5, 10, 15, 21]);
    expect(rankAxis([3, 6], { max: 40 })).toEqual(rankAxis([3, 6]));
    // Between two places there is no line, but there may be a point.
    expect(rankAxis([1, 7.4], { max: 7.5 })).toEqual({ domain: [7.5, 1], ticks: [1, 3, 5, 7] });
  });
});
