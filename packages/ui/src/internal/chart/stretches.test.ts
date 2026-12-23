import { describe, expect, it } from "vitest";

import {
  beyondUsual,
  daysText,
  type HeldPoint,
  placeStretches,
  pointFrame,
  unusualRuns,
  weekText,
  wholeFrame,
} from "./stretches";
import { chartClock } from "./time";

const DAY = 86_400_000;
const MONDAY = Date.UTC(2026, 1, 2);
const clock = chartClock([], { interval: "week", zone: "UTC" });
const weeks = Array.from({ length: 10 }, (_, week) => MONDAY + week * 7 * DAY);

const held = (value: number | null, usual: number | null, unusual = false): HeldPoint => ({
  value,
  usual,
  unusual,
});

describe("the frame of a plot", () => {
  it("runs from the first point to the last in a chart of its own", () => {
    const { xs, start, end } = pointFrame(weeks);
    expect([xs[0], xs.at(-1), start, end]).toEqual([0, 1, weeks[0], weeks.at(-1)]);
    expect(pointFrame([MONDAY]).xs).toEqual([0.5]);
    expect(pointFrame([]).xs).toEqual([]);
  });

  it("runs from the first Monday to the last Sunday with stretches, a point mid-week", () => {
    const { xs, edges, end } = wholeFrame(weeks, clock);
    expect(end).toBe(MONDAY + 70 * DAY);
    expect(xs[0]).toBeCloseTo(0.05);
    expect(xs.at(-1)).toBeCloseTo(0.95);
    expect(edges(2, 3)).toEqual([expect.closeTo(0.2), expect.closeTo(0.4)]);
  });

  it("holds one single week, and none", () => {
    expect(wholeFrame([MONDAY], clock).xs).toEqual([0.5]);
    expect(wholeFrame([], clock).xs).toEqual([]);
  });

  it("covers a month from its first day to its last", () => {
    const months = [1, 2, 3].map((month) => Date.UTC(2026, month - 1, 1));
    const { edges } = wholeFrame(months, chartClock([], { interval: "month", zone: "UTC" }));
    const days = 31 + 28 + 31;
    expect(edges(1, 1)).toEqual([expect.closeTo(31 / days), expect.closeTo(59 / days)]);
  });
});

describe("where the stretches stand", () => {
  it("is on the weeks their days are in, from left to right, by their place in the list", () => {
    const placed = placeStretches(
      [
        { from: "2026-03-04", to: "2026-03-19" },
        { from: "2026-02-10", to: "2026-02-12" },
        { from: "2027-02-10", to: "2027-02-12" },
      ],
      weeks,
      clock,
    );
    expect(placed).toEqual([
      { index: 1, from: 1, to: 1 },
      { index: 0, from: 4, to: 6 },
    ]);
  });
});

describe("what is beyond the usual", () => {
  const points = [
    held(10, null, true),
    held(12, 10),
    held(20, 10, true),
    held(18, 11, true),
    held(5, 11, true),
    held(null, 11, true),
    held(4, 11, true),
    held(11, 11, true),
  ];

  it("runs as long as it stays on one side, and needs a value, a usual and the caller's word", () => {
    expect(unusualRuns(points)).toEqual([
      { from: 2, to: 3, direction: "more" },
      { from: 4, to: 4, direction: "less" },
      { from: 6, to: 6, direction: "less" },
    ]);
  });

  it("adds up over a stretch, and only what the caller calls unusual", () => {
    expect(beyondUsual(points, 1, 3)).toEqual({ sum: 17 });
    expect(beyondUsual(points, 2, 4)).toEqual({ sum: 11 });
  });

  it("tells nothing unusual from nobody knows", () => {
    expect(beyondUsual(points, 1, 1)).toBeNull();
    expect(beyondUsual(points, 0, 0)).toBeUndefined();
    expect(beyondUsual(points, 5, 5)).toBeUndefined();
  });
});

describe("the days of a stretch in words", () => {
  const at = (month: number, date: number, year = 2026) => Date.UTC(year, month - 1, date);
  const german = { locale: "de-DE", zone: "UTC", until: "bis" };
  const english = { locale: "en-GB", zone: "UTC", until: "to" };

  it("say a shared month once", () => {
    expect(daysText(at(3, 4), at(3, 19), german)).toBe("4. bis 19. März");
    expect(daysText(at(3, 4), at(3, 19), english)).toBe("4 to 19 Mar");
    expect(daysText(at(3, 4), at(3, 19), { ...english, locale: "en-US" })).toBe("Mar 4 to 19");
  });

  it("say both months, and the year where the caller asks for it", () => {
    expect(daysText(at(12, 15, 2025), at(1, 3), german)).toBe("15. Dez. bis 3. Jan.");
    expect(daysText(at(12, 15, 2025), at(1, 3), { ...german, withYear: true })).toBe(
      "15. Dez. 2025 bis 3. Jan. 2026",
    );
  });

  it("name a week by the day it begins on", () => {
    const weekFrom = (day: string) => `Woche ab ${day}`;
    expect(weekText(at(3, 9), "de-DE", "UTC", { weekFrom })).toBe("Woche ab 9. März");
  });

  it("say one day by itself", () => {
    expect(daysText(at(3, 4), at(3, 4), german)).toBe("4. März");
  });
});
