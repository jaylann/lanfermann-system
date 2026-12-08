import { describe, expect, it } from "vitest";

import {
  heatMix,
  heatStepBounds,
  heatStepColor,
  heatStepOf,
  heatSteps,
  heatStepTextColor,
} from "./heat-scale";

describe("the steps of a count", () => {
  it("keeps zero a step of its own", () => {
    const bounds = heatStepBounds([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(heatStepOf(0, bounds)).toBe(0);
    expect(heatStepOf(null, bounds)).toBe(0);
    expect(heatStepOf(undefined, bounds)).toBe(0);
    expect(heatStepOf(-3, bounds)).toBe(0);
    expect(heatStepOf(Number.NaN, bounds)).toBe(0);
    expect(heatStepOf(1, bounds)).toBe(1);
  });

  it("splits what is above zero into quarters", () => {
    const values = Array.from({ length: 100 }, (_, index) => index + 1);
    const bounds = heatStepBounds(values);
    const counts = [0, 0, 0, 0, 0];
    for (const value of values) counts[heatStepOf(value, bounds)]!++;
    for (const count of counts.slice(1)) expect(count).toBeGreaterThanOrEqual(24);
  });

  it("does not let one busy day push every other one into the first step", () => {
    const bounds = heatStepBounds([1, 2, 3, 4, 5, 6, 7, 8, 500]);
    expect(heatStepOf(8, bounds)).toBe(4);
    expect(heatStepOf(500, bounds)).toBe(4);
    expect(heatStepOf(5, bounds)).toBeGreaterThan(1);
  });

  it("has only one step above nothing when every day is the same", () => {
    const bounds = heatStepBounds([3, 3, 3]);
    expect(heatStepOf(3, bounds)).toBe(1);
    expect(heatStepBounds([])).toEqual([0, 0, 0]);
  });

  it("leaves out what is no number, and reads shares as well as counts", () => {
    expect(heatStepBounds([null, undefined, Number.NaN, Infinity, 0])).toEqual([0, 0, 0]);
    // Shares step as the counts they are shares of: the scale has no unit.
    const shares = [0.05, 0.1, 0.2, 0.4];
    const counts = [5, 10, 20, 40];
    const shareBounds = heatStepBounds(shares);
    const countBounds = heatStepBounds(counts);
    expect(shares.map((share) => heatStepOf(share, shareBounds))).toEqual(
      counts.map((count) => heatStepOf(count, countBounds)),
    );
    expect(heatStepOf(0.05, shareBounds)).toBe(1);
  });
});

describe("the colour of a step", () => {
  it("counts five steps, from nothing", () => {
    expect(heatSteps).toEqual([0, 1, 2, 3, 4]);
  });

  it("draws nothing as the placeholder, in either tone", () => {
    expect(heatStepColor(0)).toBe("var(--lf-placeholder)");
    expect(heatStepColor(0, "neutral")).toBe("var(--lf-placeholder)");
  });

  it("mixes the hue into the placeholder in OKLab, evenly, up to all of it", () => {
    expect(heatStepColor(1)).toBe(
      "color-mix(in oklab, var(--lf-series-1) 28%, var(--lf-placeholder))",
    );
    expect(heatStepColor(4)).toBe(
      "color-mix(in oklab, var(--lf-series-1) 100%, var(--lf-placeholder))",
    );
    expect(heatStepColor(2, "neutral")).toBe(
      "color-mix(in oklab, var(--lf-text) 52%, var(--lf-placeholder))",
    );
    expect(heatMix(3, "var(--heat)")).toBe(
      "color-mix(in oklab, var(--heat) 76%, var(--lf-placeholder))",
    );
  });
});

describe("the text on a step", () => {
  it("is the ground's token for that step and tone, and the text colour on nothing", () => {
    expect(heatStepTextColor(0)).toBe("var(--lf-text)");
    expect(heatStepTextColor(3)).toBe("var(--lf-on-heat-3)");
    expect(heatStepTextColor(2, "neutral")).toBe("var(--lf-on-heat-neutral-2)");
  });
});
