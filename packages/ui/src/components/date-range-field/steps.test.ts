import { describe, expect, it } from "vitest";

import { stepDays, stepMonths } from "./steps";

const range = (from: string, to: string) => ({ from, to });

describe("a step through days", () => {
  it("moves a range by its own length", () => {
    expect(stepDays(range("2026-11-01", "2026-11-07"), -1)).toEqual(
      range("2026-10-25", "2026-10-31"),
    );
    expect(stepDays(range("2026-11-01", "2026-11-07"), 1)).toEqual(
      range("2026-11-08", "2026-11-14"),
    );
    // One day is a range of one day.
    expect(stepDays(range("2026-11-14", "2026-11-14"), 1)).toEqual(
      range("2026-11-15", "2026-11-15"),
    );
  });

  it("takes a rolling window to the same window before it", () => {
    // „Letzte 7 Tage“ on 21 November.
    expect(stepDays(range("2026-11-15", "2026-11-21"), -1)).toEqual(
      range("2026-11-08", "2026-11-14"),
    );
  });

  it("counts calendar days across a change to summer time and a leap day", () => {
    expect(stepDays(range("2026-03-23", "2026-03-31"), -1)).toEqual(
      range("2026-03-14", "2026-03-22"),
    );
    expect(stepDays(range("2028-02-28", "2028-03-01"), 1)).toEqual(
      range("2028-03-02", "2028-03-04"),
    );
  });

  it("keeps the times of day of a booking", () => {
    expect(stepDays(range("2026-11-14T09:00", "2026-11-16T17:00"), 1)).toEqual(
      range("2026-11-17T09:00", "2026-11-19T17:00"),
    );
  });

  it("stops at a limit, keeping the length", () => {
    expect(stepDays(range("2026-11-01", "2026-11-07"), 1, undefined, "2026-11-10")).toEqual(
      range("2026-11-04", "2026-11-10"),
    );
    expect(stepDays(range("2026-11-08", "2026-11-14"), -1, "2026-11-03")).toEqual(
      range("2026-11-03", "2026-11-09"),
    );
  });

  it("has nowhere to go at a limit", () => {
    expect(stepDays(range("2026-11-04", "2026-11-10"), 1, undefined, "2026-11-10")).toBeUndefined();
    expect(stepDays(range("2026-11-03", "2026-11-09"), -1, "2026-11-03")).toBeUndefined();
  });

  it("is cut to the limits where they are narrower than the range", () => {
    expect(stepDays(range("2026-11-01", "2026-11-30"), -1, "2026-10-20", "2026-11-30")).toEqual(
      range("2026-10-20", "2026-11-18"),
    );
  });

  it("steps a range given backwards as the span it covers", () => {
    expect(stepDays(range("2026-11-07", "2026-11-01"), 1)).toEqual(
      range("2026-11-08", "2026-11-14"),
    );
  });

  it("has nothing to step from without a range", () => {
    expect(stepDays(range("", ""), 1)).toBeUndefined();
  });
});

describe("a step through months", () => {
  it("moves a range by its number of months", () => {
    expect(stepMonths(range("2026-11-01", "2026-11-30"), -1)).toEqual(
      range("2026-10-01", "2026-10-31"),
    );
    expect(stepMonths(range("2026-09-01", "2026-11-30"), -1)).toEqual(
      range("2026-06-01", "2026-08-31"),
    );
    expect(stepMonths(range("2026-12-01", "2026-12-31"), 1)).toEqual(
      range("2027-01-01", "2027-01-31"),
    );
    expect(stepMonths(range("2027-01-01", "2027-01-31"), -1)).toEqual(
      range("2026-12-01", "2026-12-31"),
    );
  });

  it("takes the months a range of days touches", () => {
    // „Dieser Monat“ up to today.
    expect(stepMonths(range("2026-12-01", "2026-12-14"), -1)).toEqual(
      range("2026-11-01", "2026-11-30"),
    );
  });

  it("reaches the month max cuts, and stops there", () => {
    expect(stepMonths(range("2026-11-01", "2026-11-30"), 1, undefined, "2026-12-14")).toEqual(
      range("2026-12-01", "2026-12-31"),
    );
    expect(
      stepMonths(range("2026-12-01", "2026-12-31"), 1, undefined, "2026-12-14"),
    ).toBeUndefined();
  });

  it("stops at a limit, keeping the number of months", () => {
    expect(stepMonths(range("2026-08-01", "2026-10-31"), 1, undefined, "2026-12-14")).toEqual(
      range("2026-10-01", "2026-12-31"),
    );
    expect(stepMonths(range("2026-03-01", "2026-04-30"), -1, "2026-02-01")).toEqual(
      range("2026-02-01", "2026-03-31"),
    );
    expect(stepMonths(range("2026-02-01", "2026-03-31"), -1, "2026-02-01")).toBeUndefined();
  });
});
