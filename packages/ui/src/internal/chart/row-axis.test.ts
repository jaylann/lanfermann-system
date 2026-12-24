import { describe, expect, it } from "vitest";

import { middle, pct, rowAxis, thicknesses } from "./row-axis";

describe("rowAxis", () => {
  it("holds every value and nought, each in the order it is given in numbers", () => {
    const values = [-0.17, 0.02, 0.175, 0.09];
    const axis = rowAxis(values);
    const places = [...values, 0].sort((a, b) => a - b).map(axis.at);
    expect(places).toEqual([...places].sort((a, b) => a - b));
    for (const place of places) {
      expect(place).toBeGreaterThan(0);
      expect(place).toBeLessThan(1);
    }
  });

  it("keeps a distance twice as large twice as long, to either side", () => {
    const { at } = rowAxis([-0.2, 0.4]);
    expect(at(0.4) - at(0)).toBeCloseTo(2 * (at(0.2) - at(0)));
    expect(at(0) - at(-0.2)).toBeCloseTo(at(0.2) - at(0));
  });

  it("stands nought at the end where all values lie on one side", () => {
    expect(rowAxis([0.1, 0.3]).at(0)).toBe(0);
    expect(rowAxis([-0.1, -0.3]).at(0)).toBe(1);
  });

  it("leaves air past the outermost value, and none past nought", () => {
    const { domain } = rowAxis([10], 0.1);
    expect(domain).toEqual([0, 11]);
  });

  it("skips what is not known", () => {
    expect(rowAxis([null, 5, Number.NaN]).domain).toEqual(rowAxis([5]).domain);
  });

  it.each([[[]], [[0, 0]], [[null]]])("has an axis for %j", (values) => {
    const { at, domain } = rowAxis(values);
    expect(domain).toEqual([0, 1]);
    expect(at(0)).toBe(0);
  });

  it("covers a range from its start to its end", () => {
    const axis = rowAxis([-1, 1], 0);
    expect(axis.span(-0.5, 0.5)).toEqual({ from: 0.25, to: 0.75, cutStart: false, cutEnd: false });
  });

  it("cuts a range that goes on past the row, and says at which end", () => {
    const axis = rowAxis([-1, 1], 0);
    expect(axis.span(-3, 0.5)).toEqual({ from: 0, to: 0.75, cutStart: true, cutEnd: false });
    expect(axis.span(-0.5, 3)).toEqual({ from: 0.25, to: 1, cutStart: false, cutEnd: true });
  });

  it("does not call a range cut that ends right at the row's end", () => {
    const axis = rowAxis([-1, 1], 0);
    expect(axis.span(-1, 1)).toMatchObject({ cutStart: false, cutEnd: false });
  });
});

describe("thicknesses", () => {
  it("is as thick as the amount is large, in even px, whatever its sign", () => {
    expect(thicknesses([-200, 100, 50, -58], 28)).toEqual([28, 14, 8, 8]);
  });

  it("shows an amount that is there, and nothing for a nought", () => {
    expect(thicknesses([1000, 1, 0], 28)).toEqual([28, 2, 0]);
    expect(thicknesses([0, 0], 28)).toEqual([0, 0]);
    expect(thicknesses([], 28)).toEqual([]);
  });
});

describe("middle and pct", () => {
  it.each([1, 2, 5, 12, 28])("puts a bar of %i px on whole px", (height) => {
    const { top } = middle(height);
    expect(top).toBe(`calc(50% - ${Math.floor(height / 2)}px)`);
  });

  it("writes a share short", () => {
    expect(pct(1 / 3)).toBe("33.333%");
    expect(pct(0.1 + 0.2)).toBe("30%");
  });
});
