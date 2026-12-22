import { describe, expect, it } from "vitest";

import { furtherApart, missingAt, sameMoments, shareTime } from "./shared-time";
import { pointTimes, type TimeValue } from "./time";

const list = <Item>(length: number, at: (place: number) => Item) =>
  Array.from({ length }, (_, place) => at(place));
const date = (year: number, month: number, day: number) =>
  new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10);
const days = (length: number, from = 1) => list(length, (place) => date(2026, 11, from + place));

/** Each stop as its moment and the rows the charts have there. */
function stopsOf(charts: TimeValue[][], options?: Parameters<typeof shareTime>[1]) {
  const shared = shareTime(charts, options);
  const rows = charts.map((values) =>
    shared.rowsAt(pointTimes(values, shared.clock, options?.zone)),
  );
  return shared.times.map((time, stop) => [
    new Date(time).toISOString().slice(5, 16),
    ...rows.map((each) => each[stop]),
  ]);
}

describe("shareTime", () => {
  const zone = "Europe/Berlin";

  it("reads a date, a time on it and midnight in Greenwich as one day", () => {
    const dates = days(3);
    const noon = dates.map((day) => `${day}T11:00:00Z`);
    const midnight = dates.map((day) => new Date(`${day}T00:00:00Z`));
    expect(stopsOf([dates, noon, midnight], { zone })).toEqual([
      ["11-01T00:00", 0, 0, 0],
      ["11-02T00:00", 1, 1, 1],
      ["11-03T00:00", 2, 2, 2],
    ]);
  });

  it("gives each stop as the first chart that has it names it", () => {
    const { given } = shareTime([["2026-11-02T08:00:00Z"], days(3)], { zone });
    expect(given).toEqual(["2026-11-01", "2026-11-02T08:00:00Z", "2026-11-03"]);
  });

  it("keeps two moments of one chart on one day apart", () => {
    const twice = ["2026-11-01T07:00:00Z", "2026-11-02T07:00:00Z", "2026-11-02T19:00:00Z"];
    expect(stopsOf([days(3), twice], { zone })).toEqual([
      ["11-01T00:00", 0, 0],
      ["11-02T00:00", 1, undefined],
      ["11-02T08:00", undefined, 1],
      ["11-02T20:00", undefined, 2],
      ["11-03T00:00", 2, undefined],
    ]);
  });

  it("keeps two rows of one moment apart, and says where each stands", () => {
    const shared = shareTime([["2026-11-01", "2026-11-02", "2026-11-02", "2026-11-03"]]);
    expect(shared.times).toHaveLength(4);
    expect(shared.given).toEqual(["2026-11-01", "2026-11-02", "2026-11-02", "2026-11-03"]);
  });

  it("reads weeks from Monday and from Sunday as the same, on the closest chart's day", () => {
    const monday = list(3, (week) => date(2026, 11, 2 + week * 7));
    const sunday = list(4, (week) => date(2026, 11, 1 + week * 7));
    expect(stopsOf([monday, sunday])).toEqual([
      ["11-02T00:00", 0, 0],
      ["11-09T00:00", 1, 1],
      ["11-16T00:00", 2, 2],
      ["11-22T00:00", undefined, 3],
    ]);
  });

  it("leaves a month among weeks on its 1st, and on the week that begins there", () => {
    const weeks = list(6, (week) => date(2026, 5, 18 + week * 7));
    const months = ["2026-05-01", "2026-06-01", "2026-07-01"];
    const stops = stopsOf([weeks, months]);
    expect(stops[0]).toEqual(["05-01T00:00", undefined, 0]);
    expect(stops[3]).toEqual(["06-01T00:00", 2, 1]);
    expect(stops.at(-1)).toEqual(["07-01T00:00", undefined, 2]);
    expect(stops).toHaveLength(8);
  });

  it("reads the first and the last day of a month as that month", () => {
    const first = list(3, (month) => date(2026, 1 + month, 1));
    const last = list(3, (month) => date(2026, 2 + month, 0));
    expect(stopsOf([first, last])).toHaveLength(3);
  });

  it("reads hours by the moment", () => {
    const hours = list(4, (hour) => Date.UTC(2026, 10, 1, hour));
    const halves = list(2, (hour) => Date.UTC(2026, 10, 1, hour, 30));
    expect(shareTime([hours, halves], { zone }).times).toHaveLength(6);
  });

  it("finds the stop of a moment another clock named", () => {
    const shared = shareTime([days(3)], { zone });
    expect(shared.indexOf("2026-11-02T08:00:00Z")).toBe(1);
    expect(shared.indexOf("2026-12-02")).toBeUndefined();
    const hours = list(72, (hour) => Date.UTC(2026, 9, 31, 23 + hour));
    expect(shareTime([hours, days(3)], { zone }).indexOf("2026-11-02")).toBe(24);
  });

  it("has no stops without a moment", () => {
    expect(shareTime([[], []]).times).toEqual([]);
    expect(shareTime([["bald"]]).times).toEqual([]);
  });
});

describe("missingAt", () => {
  const day = 86_400_000;
  const times = list(29, (place) => place * day);
  const rows = (has: (day: number) => boolean) => times.map((_, at) => (has(at) ? at : undefined));

  it("finds no gap between the weeks among days", () => {
    expect(
      missingAt(
        rows((at) => at % 7 === 0),
        times,
      ).size,
    ).toBe(0);
  });

  it("finds the days around a week that is missing", () => {
    const missing = missingAt(
      rows((at) => at % 7 === 0 && at !== 14),
      times,
    );
    expect([...missing]).toEqual(list(13, (place) => 8 + place));
  });

  it("finds a missing day, and none before the first or after the last", () => {
    expect([
      ...missingAt(
        rows((at) => at > 3 && at < 20 && at !== 9),
        times,
      ),
    ]).toEqual([9]);
  });

  it("takes a longer month for no gap", () => {
    const months = list(12, (month) => Date.UTC(2026, month, 1));
    const stops = [...months, Date.UTC(2026, 1, 15)].sort((a, b) => a - b);
    const at = stops.map((time) => (months.includes(time) ? 0 : undefined));
    expect(missingAt(at, stops).size).toBe(0);
  });
});

it("tells weeks among days from days among days", () => {
  const day = 86_400_000;
  const all = list(29, (place) => place * day);
  expect(
    furtherApart(
      all.filter((_, at) => at % 7 === 0),
      all,
    ),
  ).toBe(true);
  expect(furtherApart(all.slice(3, 20), all)).toBe(false);
  expect(furtherApart([all[0]!], all)).toBe(true);
  expect(furtherApart([all.at(-1)!], all)).toBe(false);
});

it("compares moments one by one, dates by their time", () => {
  expect(sameMoments([new Date(5), "2026-11-01"], [new Date(5), "2026-11-01"])).toBe(true);
  expect(sameMoments([new Date(5)], [new Date(6)])).toBe(false);
  expect(sameMoments(["2026-11-01"], ["2026-11-01", "2026-11-02"])).toBe(false);
  expect(sameMoments(undefined, [])).toBe(false);
});
