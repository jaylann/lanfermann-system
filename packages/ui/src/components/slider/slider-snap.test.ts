import { describe, expect, it } from "vitest";

import {
  inputStep,
  nearest,
  newPull,
  paged,
  pulled,
  same,
  type Scale,
  stepped,
  type Zone,
} from "./slider-snap";

const scale = (stops: readonly number[], rest: Partial<Scale> = {}): Scale => ({
  ...{ min: 0, max: 100, step: 1, stops },
  ...rest,
});

const zone = (px: number): Zone => ({ take: px, hold: px });

describe("a pull", () => {
  const near = scale([40, 60]);

  it("rests on a mark it comes near, and on the steps everywhere else", () => {
    expect(pulled(38, near, zone(2), newPull()).value).toBe(40);
    expect(pulled(37, near, zone(2), newPull()).value).toBe(37);
    expect(pulled(36.6, near, zone(2), newPull()).value).toBe(37);
  });

  it("takes the nearer of two marks", () => {
    expect(pulled(51, scale([50, 53]), zone(5), newPull()).value).toBe(50);
    expect(pulled(52, scale([50, 53]), zone(5), newPull()).value).toBe(53);
  });

  it("is held by a mark only once, so the values beside it can be had", () => {
    const values: number[] = [];
    let pull = newPull();
    for (const at of [36, 39, 41, 44, 41, 40, 39]) {
      const next = pulled(at, near, zone(2), pull);
      values.push(next.value);
      pull = next.pull;
    }
    expect(values).toEqual([36, 40, 40, 44, 41, 40, 39]);
  });

  it("stays on the mark a press went to while the finger trembles", () => {
    const press = pulled(43, near, { take: 4, hold: 5 }, newPull());
    expect(press.value).toBe(40);
    const tremble = pulled(44.6, near, zone(2), press.pull);
    expect(tremble.value).toBe(40);
    expect(pulled(45.4, near, zone(2), tremble.pull).value).toBe(45);
    // What a pull caught is not held further than it was caught from.
    expect(pulled(43, near, zone(2), pulled(41, near, zone(2), newPull()).pull).value).toBe(43);
  });

  it("goes on to a nearer mark while one still holds it", () => {
    const close = scale([50, 53]);
    const press = pulled(48, close, zone(4), newPull());
    expect(press.value).toBe(50);
    expect(pulled(52.6, close, zone(2), press.pull).value).toBe(53);
  });

  it("still stands on a mark between two steps that it has left", () => {
    const between = scale([18.5]);
    const past = pulled(19, between, zone(0.2), pulled(18.6, between, zone(0.2), newPull()).pull);
    expect(past.value).toBe(19);
    expect(pulled(18.6, between, zone(0.2), past.pull).value).toBe(18.5);
    expect(pulled(18.2, between, zone(0.2), past.pull).value).toBe(18);
  });

  it("reaches the end where the last step is a short one", () => {
    const short = scale([], { max: 1310, step: 100 });
    expect(pulled(1310, short, zone(5), newPull()).value).toBe(1310);
    expect(pulled(1302, short, zone(5), newPull()).value).toBe(1300);
  });

  it("is held by nothing before the slider has a width", () => {
    expect(pulled(41, near, zone(0), newPull()).value).toBe(41);
  });
});

describe("an arrow", () => {
  it("goes along the steps and stops on a mark it would pass", () => {
    const coarse = scale([12], { step: 5 });
    expect(stepped(5, 1, 5, coarse)).toBe(10);
    expect(stepped(10, 1, 5, coarse)).toBe(12);
    expect(stepped(12, 1, 5, coarse)).toBe(15);
    expect(stepped(15, -1, 5, coarse)).toBe(12);
    expect(stepped(12, -1, 5, coarse)).toBe(10);
  });

  it("takes a large step with Shift, and stops on a mark there too", () => {
    expect(stepped(20, 1, 10, scale([]))).toBe(30);
    expect(stepped(20, 1, 10, scale([24]))).toBe(24);
    expect(stepped(20, -1, 10, scale([24]))).toBe(10);
  });

  it("stays on the scale", () => {
    expect(stepped(99.5, 1, 1, scale([99.5]))).toBe(100);
    expect(stepped(100, 1, 1, scale([]))).toBe(100);
    expect(stepped(0, -1, 1, scale([]))).toBe(0);
  });

  it("writes no noise of adding floats", () => {
    const tenths = scale([], { max: 1, step: 0.1 });
    let value = 0;
    const values = Array.from({ length: 10 }, () => (value = stepped(value, 1, 0.1, tenths)));
    expect(values).toEqual([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]);
  });

  it("does not stop on the mark it stands on, however that was written", () => {
    const tenths = scale([0.1 + 0.2], { max: 1, step: 0.1 });
    expect(stepped(0.3, 1, 0.1, tenths)).toBe(0.4);
  });
});

describe("a page key", () => {
  it("goes from mark to mark, and past the last one to the end", () => {
    const marks = scale([20, 70]);
    expect(paged(0, 1, marks)).toBe(20);
    expect(paged(20, 1, marks)).toBe(70);
    expect(paged(70, 1, marks)).toBe(100);
    expect(paged(70, -1, marks)).toBe(20);
    expect(paged(20, -1, marks)).toBe(0);
  });
});

describe("a value set at once", () => {
  it("goes to the nearest step or mark", () => {
    const marks = scale([1234], { max: 2000, step: 100 });
    expect(nearest(1234, marks)).toBe(1234);
    expect(nearest(1230, marks)).toBe(1234);
    expect(nearest(1210, marks)).toBe(1200);
    expect(nearest(1290, marks)).toBe(1300);
  });
});

describe("the input's step", () => {
  it("is the scale's own while every value lies on one", () => {
    expect(inputStep(scale([]), [8, 20])).toBe(1);
    expect(inputStep(scale([], { max: 1, step: 0.01 }), [0.15, 0.2])).toBe(0.01);
    expect(inputStep(scale([], { min: 0.3, max: 1, step: 0.1 }), [0.3, 0.7])).toBe(0.1);
    expect(inputStep(scale([]), [])).toBe(1);
  });

  it("is fine enough for a value between two", () => {
    expect(inputStep(scale([]), [18.5])).toBe(0.1);
    expect(inputStep(scale([], { max: 9000, step: 10 }), [2063])).toBe(1);
    expect(inputStep(scale([], { max: 1, step: 0.1 }), [0.125])).toBe(0.001);
  });

  it("has no more than ten decimals", () => {
    expect(inputStep(scale([]), [100 / 3])).toBe(1e-10);
  });

  it("is never so fine that a large value can no longer take it", () => {
    const step = inputStep(scale([], { max: 2e6, step: 1000 }), [4_100_000 / 3]);
    expect(step).toBe(1e-7);
    expect(4_100_000 / 3 + step).toBeGreaterThan(4_100_000 / 3);
  });

  it("reaches the end of a scale whose last step is a short one", () => {
    expect(inputStep(scale([], { max: 40, step: 15 }), [40])).toBe(1);
    expect(inputStep(scale([], { max: 40, step: 15 }), [30])).toBe(15);
  });
});

it("takes two values for one place where only the noise of floats differs", () => {
  expect(same(0.1 + 0.2, 0.3, { min: 0, max: 1 })).toBe(true);
  expect(same(0.3, 0.31, { min: 0, max: 1 })).toBe(false);
});
