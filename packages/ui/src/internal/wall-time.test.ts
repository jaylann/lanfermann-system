import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { calendarTimeOf, momentIn, momentOfWallTime, wallTimeOf } from "./wall-time";

const HOUR = 3_600_000;
const utc = (iso: string) => Date.parse(`${iso}Z`);

/** Zones whose clocks do something of their own: whole hours, half ones, at midnight, never. */
const zones = [
  "Europe/Berlin",
  "America/New_York",
  "Africa/Cairo",
  "Australia/Lord_Howe",
  "Australia/Adelaide",
  "America/Havana",
  "Pacific/Apia",
];

describe.each(zones)("the clocks of %s, asked by name", (zone) => {
  const machine = process.env.TZ;
  beforeAll(() => {
    process.env.TZ = zone;
  });
  afterAll(() => {
    if (machine === undefined) delete process.env.TZ;
    else process.env.TZ = machine;
  });

  it("say what the machine's own say there, at every hour of three years", () => {
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(zone);
    for (let time = utc("2024-01-01T00:20"); time < utc("2027-01-01T00:00"); time += HOUR) {
      const wall = wallTimeOf(time);
      expect(wallTimeOf(time, zone)).toBe(wall);
      expect(momentOfWallTime(wall, zone)).toBe(momentOfWallTime(wall));
    }
  });
});

describe("an hour that comes twice, and one that is skipped", () => {
  it("is the first of the two, and as far after the change as it was written", () => {
    expect(momentOfWallTime(utc("2026-10-25T02:30"), "Europe/Berlin")).toBe(
      utc("2026-10-25T00:30"),
    );
    expect(momentOfWallTime(utc("2026-03-29T02:30"), "Europe/Berlin")).toBe(
      utc("2026-03-29T01:30"),
    );
  });
});

describe("a value read in a zone", () => {
  it("is a day of the calendar at the same place everywhere", () => {
    for (const zone of [undefined, "UTC", ...zones]) {
      expect(calendarTimeOf("2026-10-25", zone)).toBe(utc("2026-10-25T00:00"));
      expect(calendarTimeOf("2026-10", zone)).toBe(utc("2026-10-01T00:00"));
      expect(calendarTimeOf("2026", zone)).toBe(utc("2026-01-01T00:00"));
      expect(calendarTimeOf("2026-10-25T09:30", zone)).toBe(utc("2026-10-25T09:30"));
    }
  });

  it("is the day of its zone where it is a moment", () => {
    const late = "2026-12-16T23:30:00Z";
    expect(calendarTimeOf(late, "Europe/Berlin")).toBe(utc("2026-12-17T00:30"));
    expect(calendarTimeOf(new Date(late), "UTC")).toBe(utc("2026-12-16T23:30"));
    expect(calendarTimeOf(Date.parse(late), "America/New_York")).toBe(utc("2026-12-16T18:30"));
  });

  it("begins a day, and tells a time, by the zone's clocks where the moment is asked", () => {
    expect(momentIn("2026-12-17", "Europe/Berlin")).toBe(utc("2026-12-16T23:00"));
    expect(momentIn("2026-07-17T14:05", "Europe/Berlin")).toBe(utc("2026-07-17T12:05"));
    expect(momentIn("2026-07-17 14:05:30", "Europe/Berlin")).toBe(utc("2026-07-17T12:05:30"));
    expect(momentIn("2026-07-17T14:05+05:00", "Europe/Berlin")).toBe(utc("2026-07-17T09:05"));
  });

  it("is no time where it is no date", () => {
    expect(momentIn("bald", "Europe/Berlin")).toBeNaN();
    expect(calendarTimeOf("bald", "Europe/Berlin")).toBeNaN();
    expect(calendarTimeOf(Number.NaN, "Europe/Berlin")).toBeNaN();
    expect(momentIn("2026-10-25T31:00", "Europe/Berlin")).toBeNaN();
  });
});
