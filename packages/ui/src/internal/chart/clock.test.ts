import { describe, expect, it } from "vitest";

import { firstIncomplete } from "./incomplete";
import { placeMarkers } from "./markers";
import { chartClock, pointLabel, pointTimes, tickLabel, timeTicks } from "./time";

const zone = "Europe/Berlin";
const HOUR = 3_600_000;
const utc = (iso: string) => Date.parse(`${iso}Z`);
/** `count` moments an hour (or `step` hours) apart. */
const hoursFrom = (first: string, count: number, step = 1) =>
  Array.from({ length: count }, (_, index) => utc(first) + index * step * HOUR);

describe("a chart of days", () => {
  it("places every day as far from the last, over both changes of the clock", () => {
    for (const days of [
      ["2026-10-24", "2026-10-25", "2026-10-26"],
      ["2026-03-28", "2026-03-29", "2026-03-30"],
    ]) {
      const clock = chartClock(days, { zone });
      expect(clock.interval).toBe("day");
      const [first, second, third] = days.map(clock.read);
      expect(second! - first!).toBe(24 * HOUR);
      expect(third! - second!).toBe(24 * HOUR);
    }
  });

  it("counts a moment on the day it falls on in the zone", () => {
    const midnights = ["2026-10-24T22:00:00Z", "2026-10-25T23:00:00Z", "2026-10-26T23:00:00Z"];
    const label = (zone: string) => {
      const clock = chartClock(midnights, { zone });
      return midnights.map((value) =>
        pointLabel(clock.read(value), clock.interval, { zone: clock.zone }),
      );
    };
    expect(label("Europe/Berlin")).toEqual(["So., 25. Okt.", "Mo., 26. Okt.", "Di., 27. Okt."]);
    expect(label("UTC")).toEqual(["Sa., 24. Okt.", "So., 25. Okt.", "Mo., 26. Okt."]);
  });
});

describe("a chart of days with two moments in the hour that comes twice", () => {
  const place = (night: string[]) => {
    const values = [
      "2026-10-23T10:00:00Z",
      "2026-10-24T10:00:00Z",
      ...night,
      "2026-10-26T10:00:00Z",
    ];
    const clock = chartClock(values, { zone });
    expect(clock).toMatchObject({ interval: "day", zone: "UTC" });
    return pointTimes(values, clock, zone);
  };

  it("gives each a time of its own where both read 02:30", () => {
    const points = place(["2026-10-25T00:30:00Z", "2026-10-25T01:30:00Z"]);
    expect(points.map(({ index }) => index)).toEqual([0, 1, 2, 3, 4]);
    expect(new Set(points.map(({ time }) => time)).size).toBe(5);
    expect(points[3]!.time - points[2]!.time).toBe(1);
  });

  it("keeps their order where the later one reads earlier, in whatever order they are given", () => {
    const early = "2026-10-25T00:45:00Z";
    const late = "2026-10-25T01:15:00Z";
    expect(place([early, late]).map(({ index }) => index)).toEqual([0, 1, 2, 3, 4]);
    const points = place([late, early]);
    expect(points.map(({ index }) => index)).toEqual([0, 1, 3, 2, 4]);
    points
      .slice(1)
      .forEach(({ time }, before) => expect(time).toBeGreaterThan(points[before]!.time));
  });

  it("moves nothing else, and leaves out what is no moment", () => {
    const days = ["2026-10-26", "bald", "2026-10-24", "2026-10-25"];
    expect(pointTimes(days, chartClock(days, { zone }), zone)).toEqual([
      { index: 2, time: utc("2026-10-24T00:00") },
      { index: 3, time: utc("2026-10-25T00:00") },
      { index: 0, time: utc("2026-10-26T00:00") },
    ]);
  });
});

describe("a chart of hours over the day of 25 hours", () => {
  // Midnight to midnight on 25 October in Berlin: 22:00 UTC to 23:00 UTC.
  const values = hoursFrom("2026-10-24T22:00", 26);
  const clock = chartClock(values, { zone });
  const times = values.map(clock.read);
  const labelled = (time: number) => pointLabel(time, "hour", { zone }).slice(-5);

  it("keeps all 25 hours, each an hour from the last", () => {
    expect(clock).toMatchObject({ interval: "hour", zone });
    expect(times).toEqual(values);
    expect(times.map(labelled).slice(0, 5)).toEqual(["00:00", "01:00", "02:00", "02:00", "03:00"]);
    expect(pointLabel(times[25]!, "hour", { zone })).toContain("Mo., 26. Okt.");
  });

  it("marks whole hours of the clock and names both midnights", () => {
    const ticks = timeTicks(times[0]!, times.at(-1)!, clock);
    const labels = ticks.map((tick) => tickLabel(tick, "de-DE", zone));
    expect(labels).toEqual(["25. Okt.", "06:00", "12:00", "18:00", "26. Okt."]);
    // The night is seven hours wide, the morning six.
    expect(ticks[1]!.time - ticks[0]!.time).toBe(7 * HOUR);
    expect(ticks[2]!.time - ticks[1]!.time).toBe(6 * HOUR);
  });

  it("gives a marker to the hour it fell in, of the two that read the same", () => {
    const at = (iso: string) =>
      placeMarkers([{ at: iso, label: "" }], times, clock).flags.map(({ index }) => index);
    expect(at("2026-10-25T00:30:00Z")).toEqual([2]);
    expect(at("2026-10-25T01:30:00Z")).toEqual([3]);
    expect(at("2026-10-25T02:30:00Z")).toEqual([4]);
  });

  it("starts counting at the hour that holds the moment, of the two that read the same", () => {
    const from = (iso: string) => firstIncomplete({ from: iso }, times, clock);
    expect(from("2026-10-25T00:30:00Z")).toBe(2);
    expect(from("2026-10-25T01:00:00Z")).toBe(3);
  });

  it("holds the whole night in the first of points at 0, 6, 12 and 18 o'clock", () => {
    const quarters = ["2026-10-25T00:00", "2026-10-25T06:00", "2026-10-25T12:00"];
    const clock = chartClock(quarters, { zone });
    const times = quarters.map(clock.read);
    const late = "2026-10-25T05:30";
    expect(firstIncomplete({ from: late }, times, clock)).toBe(0);
    expect(placeMarkers([{ at: late, label: "" }], times, clock).flags[0]?.index).toBe(0);
  });

  it("changes point after six hours where the points are six hours apart by the moment", () => {
    const values = hoursFrom("2026-10-24T22:00", 4, 6);
    const clock = chartClock(values, { zone });
    expect(firstIncomplete({ from: values[1]! }, values, clock)).toBe(1);
  });

  it("stays a chart of moments where the caller calls its hours days", () => {
    const named = chartClock(values, { zone, interval: "day" });
    expect(named).toMatchObject({ interval: "day", zone });
    expect(new Set(values.map(named.read)).size).toBe(values.length);
  });
});

describe("a chart of hours over the day of 23 hours", () => {
  it("marks the hour the clocks skip once, as the one after it", () => {
    const values = hoursFrom("2026-03-29T00:00", 4);
    const ticks = timeTicks(values[0]!, values.at(-1)!, { interval: "hour", zone });
    expect(ticks.map((tick) => tickLabel(tick, "de-DE", zone))).toEqual([
      "01:00",
      "03:00",
      "04:00",
      "05:00",
    ]);
  });
});
