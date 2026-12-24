import { describe, expect, it } from "vitest";

import { ORDERED_QUIET, ORDERED_SHARES, orderedPaint, orderedQuietPaint } from "./ordered-scale";
import { seriesPaint } from "./series-color";

const COUNTS = [2, 3, 4, 5, 6];

describe("the steps of the ordered scale", () => {
  it.each(COUNTS)("of %s parts fall from the full accent, and stay above a quiet part", (count) => {
    const shares = ORDERED_SHARES[count]!;
    expect(shares).toHaveLength(count);
    expect(shares[0]).toBe(100);
    for (const [index, share] of shares.slice(1).entries()) {
      expect(share).toBeLessThan(shares[index]!);
    }
    expect(shares.at(-1)).toBeGreaterThan(ORDERED_QUIET * 2);
  });

  it("of three parts are the ones Justin picked", () => {
    expect(ORDERED_SHARES[3]).toEqual([100, 55, 28]);
  });
});

describe("the paint of a step", () => {
  it("is series 1 itself for the first, however many follow", () => {
    for (const count of [1, ...COUNTS]) expect(orderedPaint(1, count)).toEqual(seriesPaint(1));
  });

  it("is mixed with the surface the part stands on, not see-through", () => {
    expect(orderedPaint(2, 3)).toEqual({
      fill: "color-mix(in oklab, var(--lf-series-1) calc(100% - 45% * var(--lf-ordered-reach)), var(--surface-below))",
      on: "var(--lf-on-ordered)",
    });
    expect(orderedQuietPaint.fill).toContain("var(--surface-below)");
  });

  it("never cycles: past the sixth every part wears the sixth", () => {
    expect(orderedPaint(7, 9)).toEqual(orderedPaint(6, 6));
    expect(orderedPaint(2, 9)).toEqual(orderedPaint(2, 6));
  });

  it("is a step there is for a place that is none", () => {
    expect(orderedPaint(0, 3)).toEqual(orderedPaint(1, 3));
    expect(orderedPaint(4, 3)).toEqual(orderedPaint(3, 3));
    expect(orderedPaint(Number.NaN, 3)).toEqual(orderedPaint(1, 3));
    expect(orderedPaint(2, Number.NaN)).toEqual(seriesPaint(1));
  });
});
