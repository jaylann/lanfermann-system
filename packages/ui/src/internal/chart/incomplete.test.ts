import { describe, expect, it } from "vitest";

import { firstIncomplete } from "./incomplete";
import { type ChartClock, type TimeInterval, toTime } from "./time";

/** The clock of a chart read where the test runs. */
const local = (interval: TimeInterval): ChartClock => ({ interval, zone: undefined, read: toTime });

const day = (year: number, month: number, date: number, hours = 0) =>
  new Date(year, month - 1, date, hours).getTime();

/** Five days, 16 to 20 November 2026. */
const days = [16, 17, 18, 19, 20].map((date) => day(2026, 11, date));
const months = [day(2026, 9, 1), day(2026, 10, 1), day(2026, 11, 1)];

describe("the old value", () => {
  it("leaves every point counted without it, or with false", () => {
    expect(firstIncomplete(undefined, days, local("day"))).toBeNull();
    expect(firstIncomplete(false, days, local("day"))).toBeNull();
  });

  it("still counts only the last point with true", () => {
    expect(firstIncomplete(true, days, local("day"))).toBe(4);
    expect(firstIncomplete(true, [days[0]!], local("day"))).toBe(0);
  });

  it("counts nothing on a chart without points", () => {
    expect(firstIncomplete(true, [], local("day"))).toBeNull();
    expect(firstIncomplete({ last: 3 }, [], local("day"))).toBeNull();
    expect(firstIncomplete({ from: "2026-11-18" }, [], local("day"))).toBeNull();
  });
});

describe("a moment from which points are still counted", () => {
  it("starts at the point of that day, in any of the forms x takes", () => {
    expect(firstIncomplete({ from: "2026-11-18" }, days, local("day"))).toBe(2);
    expect(firstIncomplete({ from: new Date(2026, 10, 18) }, days, local("day"))).toBe(2);
    expect(firstIncomplete({ from: day(2026, 11, 18) }, days, local("day"))).toBe(2);
  });

  it("takes in the whole point whose stretch holds a moment between two points", () => {
    expect(firstIncomplete({ from: "2026-11-18T12:00" }, days, local("day"))).toBe(2);
    expect(firstIncomplete({ from: "2026-11-18T23:59" }, days, local("day"))).toBe(2);
    // Mid October on a chart of months: October is still being counted.
    expect(firstIncomplete({ from: "2026-10-15" }, months, local("month"))).toBe(1);
  });

  it("starts at the next point where the moment falls on a day missing from the data", () => {
    const gappy = days.filter((_, index) => index !== 2);
    expect(firstIncomplete({ from: "2026-11-18T09:00" }, gappy, local("day"))).toBe(2);
  });

  it("counts every point from a moment before the data", () => {
    expect(firstIncomplete({ from: "2026-11-01" }, days, local("day"))).toBe(0);
    expect(firstIncomplete({ from: "2026-11-16T08:00" }, days, local("day"))).toBe(0);
  });

  it("counts none from a moment after the last point's stretch", () => {
    expect(firstIncomplete({ from: "2026-11-21" }, days, local("day"))).toBeNull();
    expect(firstIncomplete({ from: "2026-11-20T18:00" }, days, local("day"))).toBe(4);
  });

  it("counts none from a moment it cannot read", () => {
    expect(firstIncomplete({ from: "bald" }, days, local("day"))).toBeNull();
  });
});

describe("a count of points still being counted", () => {
  it("counts the last ones", () => {
    expect(firstIncomplete({ last: 1 }, days, local("day"))).toBe(4);
    expect(firstIncomplete({ last: 3 }, days, local("day"))).toBe(2);
    expect(firstIncomplete({ last: 2.7 }, days, local("day"))).toBe(3);
  });

  it("counts every point where it is as large as the data or larger", () => {
    expect(firstIncomplete({ last: 5 }, days, local("day"))).toBe(0);
    expect(firstIncomplete({ last: 40 }, days, local("day"))).toBe(0);
  });

  it("counts none where it is under one or no number", () => {
    expect(firstIncomplete({ last: 0 }, days, local("day"))).toBeNull();
    expect(firstIncomplete({ last: -2 }, days, local("day"))).toBeNull();
    expect(firstIncomplete({ last: Number.NaN }, days, local("day"))).toBeNull();
  });
});
