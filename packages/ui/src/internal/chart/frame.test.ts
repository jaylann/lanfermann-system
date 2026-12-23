import { describe, expect, it } from "vitest";

import { overAYear, pointFrame, weekHeads, wholeFrame } from "./frame";
import { placeStretches } from "./stretches";
import { chartClock } from "./time";

const DAY = 86_400_000;
const MONDAY = Date.UTC(2026, 1, 2);
const clock = chartClock([], { interval: "week", zone: "UTC" });
const weeks = Array.from({ length: 10 }, (_, week) => MONDAY + week * 7 * DAY);

describe("the frame of a plot", () => {
  it("runs from the first point to the last in a chart of its own", () => {
    const { xs, start, end } = pointFrame(weeks);
    expect([xs[0], xs.at(-1), start, end]).toEqual([0, 1, weeks[0], weeks.at(-1)]);
    expect(pointFrame([MONDAY]).xs).toEqual([0.5]);
    expect(pointFrame([]).xs).toEqual([]);
  });

  it("runs from the first Monday to the last Sunday with stretches, a point mid-week", () => {
    const { xs, spans, end } = wholeFrame(weeks, clock);
    expect(end).toBe(MONDAY + 70 * DAY);
    expect(xs[0]).toBeCloseTo(0.05);
    expect(xs.at(-1)).toBeCloseTo(0.95);
    expect(spans[2]).toEqual([MONDAY + 14 * DAY, MONDAY + 21 * DAY]);
  });

  it("takes a week from the day its point names, also where that is no Monday", () => {
    const thursdays = weeks.map((time) => time + 3 * DAY);
    const { start, end, spans } = wholeFrame(thursdays, clock);
    expect([start, end]).toEqual([thursdays[0], thursdays[0]! + 70 * DAY]);
    expect(spans[1]).toEqual([thursdays[1], thursdays[2]]);
    // 19 February is the Thursday the third of them begins on, the 18th still lies in the second.
    const place = (from: string, to: string) => placeStretches([{ from, to }], thursdays, clock)[0];
    expect(place("2026-02-19", "2026-02-19")).toMatchObject({ from: 2, to: 2 });
    expect(place("2026-02-18", "2026-02-19")).toMatchObject({ from: 1, to: 2 });
  });

  it("holds one single week, and none", () => {
    expect(wholeFrame([MONDAY], clock).xs).toEqual([0.5]);
    expect(placeStretches([{ from: "2026-02-05", to: "2026-02-06" }], [MONDAY], clock)).toEqual([
      { index: 0, from: 0, to: 0, start: 0, end: 1 },
    ]);
    expect(wholeFrame([], clock).xs).toEqual([]);
  });

  it("covers a month from its first day to its last", () => {
    const months = [1, 2, 3].map((month) => Date.UTC(2026, month - 1, 1));
    const monthly = chartClock([], { interval: "month", zone: "UTC" });
    const days = 31 + 28 + 31;
    expect(placeStretches([{ from: "2026-02-10", to: "2026-02-12" }], months, monthly)).toEqual([
      {
        index: 0,
        from: 1,
        to: 1,
        start: expect.closeTo(31 / days) as number,
        end: expect.closeTo(59 / days) as number,
      },
    ]);
  });
});

describe("a plot that shows a day twice", () => {
  it("is one of more than 365 days", () => {
    const [start, year] = [MONDAY, 365 * DAY];
    expect(overAYear({ start, end: start + year })).toBe(false);
    expect(overAYear({ start, end: start + year + DAY })).toBe(true);
    expect(overAYear(wholeFrame([], clock))).toBe(false);
  });
});

describe("the names of weeks", () => {
  const words = { locale: "de-DE", weekFrom: (day: string) => `Woche ab ${day}` };

  it("say the day each begins on, and its year only over more than one", () => {
    expect(weekHeads(weeks, clock, words)[5]).toBe("Woche ab 9. März");
    const long = Array.from({ length: 60 }, (_, week) => MONDAY + week * 7 * DAY);
    expect(weekHeads(long, clock, words)[5]).toBe("Woche ab 9. März 2026");
  });
});
