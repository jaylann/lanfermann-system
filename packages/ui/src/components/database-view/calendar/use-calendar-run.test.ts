import { describe, expect, it } from "vitest";

import { dayInSight, placeAfter, rowsThatFit } from "./use-calendar-run";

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

describe("placeAfter", () => {
  const before = { step: 160, beyond: 10 };

  it("stays on the first step in sight, whatever its size", () => {
    expect(placeAfter(1600, before, { step: 147.5, beyond: 10 })).toBe(1475);
    // Half a pixel off, as a browser rounds a place: no part of a step.
    expect(placeAfter(1600.5, before, { step: 100, beyond: 3 })).toBe(300);
  });

  it("keeps the way a scroll has gone, in steps", () => {
    expect(placeAfter(1840, before, { step: 100, beyond: 10 })).toBe(1150);
    expect(placeAfter(1440, before, { step: 200, beyond: 10 })).toBe(1800);
  });
});
