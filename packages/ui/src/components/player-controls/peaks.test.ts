import { describe, expect, it } from "vitest";

import { BAR_PITCH, BAR_WIDTH, barCount, barsOf, MIN_BAR, resample } from "./peaks";

describe("resample", () => {
  it("gives fewer bars than peaks the loudest of their share", () => {
    expect(resample([0.1, 0.9, 0.2, 0.3], 2)).toEqual([0.9, 0.3]);
    expect(resample([0.1, 0.2, 0.3, 0.4, 0.5, 0.6], 3)).toEqual([0.2, 0.4, 0.6]);
  });

  it("repeats the nearest peak for more bars than peaks", () => {
    expect(resample([0.2, 0.8], 4)).toEqual([0.2, 0.2, 0.8, 0.8]);
  });

  it("keeps as many bars as peaks", () => {
    expect(resample([0, 0.5, 1], 3)).toEqual([0, 0.5, 1]);
  });

  it("keeps each value within 0 and 1, and reads what is not a number as silence", () => {
    expect(resample([-0.4, 1.7, Number.NaN, Number.POSITIVE_INFINITY], 4)).toEqual([0, 1, 0, 0]);
  });

  it("gives no bars for no peaks or no room", () => {
    expect(resample([], 10)).toEqual([]);
    expect(resample([0.5], 0)).toEqual([]);
    expect(resample([0.5], -3)).toEqual([]);
  });
});

describe("barCount", () => {
  it("fits one bar per pitch into the width", () => {
    expect(barCount(0)).toBe(0);
    expect(barCount(-20)).toBe(0);
    expect(barCount(BAR_PITCH - 1)).toBe(0);
    expect(barCount(BAR_PITCH * 40 + 2)).toBe(40);
  });
});

describe("barsOf", () => {
  it("draws as many bars as fit, whatever the number of peaks", () => {
    expect(barsOf([0.5, 1], BAR_PITCH * 40, 40)).toHaveLength(40);
    expect(
      barsOf(
        Array.from({ length: 200 }, () => 0.5),
        BAR_PITCH * 60,
        40,
      ),
    ).toHaveLength(60);
  });

  it("draws a bar as tall as its peak against the loudest, centred on the middle line", () => {
    const bars = barsOf([0.25, 0.5], BAR_PITCH * 2, 40);
    expect(bars.map((bar) => bar.height)).toEqual([20, 40]);
    expect(bars.map((bar) => bar.y)).toEqual([10, 0]);
  });

  it("fills the height with a quiet clip too", () => {
    const bars = barsOf([0.05, 0.1], BAR_PITCH * 2, 30);
    expect(bars.map((bar) => bar.height)).toEqual([15, 30]);
  });

  it("centres each bar in its share of the width", () => {
    const width = 4 * BAR_PITCH + 3;
    const bars = barsOf([1, 1, 1, 1], width, 10);
    const slot = width / 4;
    expect(bars.map((bar) => bar.x + BAR_WIDTH / 2)).toEqual(
      [0.5, 1.5, 2.5, 3.5].map((at) => at * slot),
    );
  });

  it("keeps silence at the least height", () => {
    expect(barsOf([0, 0, 1], BAR_PITCH * 3, 40).map((bar) => bar.height)).toEqual([
      MIN_BAR,
      MIN_BAR,
      40,
    ]);
    expect(barsOf([0, 0], BAR_PITCH * 2, 40).map((bar) => bar.height)).toEqual([MIN_BAR, MIN_BAR]);
  });

  it("draws nothing without peaks, width or height", () => {
    expect(barsOf([], 200, 40)).toEqual([]);
    expect(barsOf([0.5], 0, 40)).toEqual([]);
    expect(barsOf([0.5], 200, 0)).toEqual([]);
  });
});
