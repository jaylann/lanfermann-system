import { describe, expect, it } from "vitest";

import {
  beyondAt,
  beyondUsual,
  daysText,
  dayText,
  type HeldPoint,
  overAYear,
  placeStretches,
  pointFrame,
  unusualRuns,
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
        ...{ index: 0, from: 1, to: 1 },
        start: expect.closeTo(31 / days) as number,
        end: expect.closeTo(59 / days) as number,
      },
    ]);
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
    expect(placed).toMatchObject([
      { index: 1, from: 1, to: 1, start: expect.closeTo(0.1) as number },
      { index: 0, from: 4, to: 6, end: expect.closeTo(0.7) as number },
    ]);
  });

  it("is the same whichever of its days is named first, and nowhere for what is no day", () => {
    const [there] = placeStretches([{ from: "2026-03-04", to: "2026-03-19" }], weeks, clock);
    const [back] = placeStretches([{ from: "2026-03-19", to: "2026-03-04" }], weeks, clock);
    expect(back).toEqual(there);
    expect(placeStretches([{ from: "bald", to: "2026-03-04" }], weeks, clock)).toEqual([]);
    expect(placeStretches([{ from: "2026-03-04", to: "2026-03-19" }], [], clock)).toEqual([]);
  });

  it("covers its own days, and no point, where none stands for them", () => {
    const gap = weeks.filter((_, index) => index < 4 || index > 6);
    const [stretch] = placeStretches([{ from: "2026-03-04", to: "2026-03-10" }], gap, clock);
    expect(stretch).toMatchObject({ from: 4, to: 3 });
    expect(stretch!.start).toBeCloseTo(30 / 70);
    expect(stretch!.end).toBeCloseTo(37 / 70);
  });

  it("holds the last day whole where the points are hours", () => {
    const hours = Array.from({ length: 72 }, (_, hour) => MONDAY + (hour * DAY) / 24);
    const hourly = chartClock(hours, { zone: "UTC" });
    expect(hourly.interval).toBe("hour");
    expect(placeStretches([{ from: "2026-02-02", to: "2026-02-03" }], hours, hourly)).toMatchObject(
      [{ from: 0, to: 47, start: 0, end: expect.closeTo(2 / 3) as number }],
    );
  });

  it("parts a week that two of them share on the day the second one begins", () => {
    // The Thursday and the Friday of the same week.
    const [one, other] = placeStretches(
      [
        { from: "2026-02-20", to: "2026-03-04" },
        { from: "2026-02-10", to: "2026-02-19" },
      ],
      weeks,
      clock,
    );
    expect([one!.to, other!.from]).toEqual([2, 2]);
    expect(one!.end).toBeCloseTo(18 / 70);
    expect(other!.start).toBe(one!.end);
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

  it("is nothing where a point the caller calls unusual is as usual, or nobody knows", () => {
    expect([0, 1, 2, 4, 5, 7].map((index) => beyondAt(points[index]))).toEqual([
      ...[0, 0, 10, -6, 0, 0],
    ]);
    expect(beyondAt(undefined)).toBe(0);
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

  it("say one day by itself", () => {
    expect(daysText(at(3, 4), at(3, 4), german)).toBe("4. März");
    expect(dayText(at(3, 4), "de-DE", "UTC")).toBe("4. März");
    expect(dayText(at(3, 4), "de-DE", "UTC", true)).toBe("4. März 2026");
  });
});
