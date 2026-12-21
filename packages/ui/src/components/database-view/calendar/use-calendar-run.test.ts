import { describe, expect, it } from "vitest";

import { dayInSight, rowsThatFit } from "./use-calendar-run";

describe("rowsThatFit", () => {
  it("shows as many rows as fit at their least height, six at most", () => {
    expect(rowsThatFit(721, false)).toBe(5);
    expect(rowsThatFit(719, false)).toBe(4);
    expect(rowsThatFit(2000, false)).toBe(6);
    expect(rowsThatFit(336, true)).toBe(6);
    expect(rowsThatFit(200, true)).toBe(3);
  });

  it("shows one row where the box is lower than a row, or not measured", () => {
    expect(rowsThatFit(100, false)).toBe(1);
    expect(rowsThatFit(0, false)).toBe(1);
    expect(rowsThatFit(Number.NaN, true)).toBe(1);
  });
});

describe("dayInSight", () => {
  it("is the first day in sight of the month that fills most of the rows", () => {
    // 30 November to 3 January: December's first.
    expect(dayInSight("2026-11-30", 5)).toBe("2026-12-01");
    // 14 December to 17 January: December began before the rows do.
    expect(dayInSight("2026-12-14", 5)).toBe("2026-12-14");
    // 21 December to 24 January: January's first.
    expect(dayInSight("2026-12-21", 5)).toBe("2027-01-01");
  });
});
